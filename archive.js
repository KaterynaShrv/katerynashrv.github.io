import { archiveLayout } from './archive-layout.js';

// Inline archive windows: open, lift, rearrange and return to the folder.
(() => {
  const stage = document.getElementById('archive-canvas');
  if (!stage) return;
  const folder = document.getElementById('archive-toggle');
  const layer = document.getElementById('archive-items');
  const hint = document.getElementById('archive-hint');
  const previews = [...stage.querySelectorAll('.archive-item')];
  const popup = document.getElementById('archive-popup');
  const popupImage = document.getElementById('archive-popup-image');
  const popupTitle = document.getElementById('archive-popup-title');
  let popupTrigger;
  function showPreview(item) {
    popupTrigger = item;
    popupImage.src = item.dataset.image;
    popupImage.alt = item.querySelector('img').alt;
    popupTitle.textContent = item.dataset.title;
    popup.showModal();
    document.body.classList.add('has-dialog');
  }
  popup.querySelector('.archive-popup-close').addEventListener('click',()=>popup.close());
  popup.addEventListener('click',event=>{if(event.target===popup)popup.close();});
  popup.addEventListener('close',()=>{
    document.body.classList.remove('has-dialog');
    popupImage.removeAttribute('src');
    popupTrigger?.focus({preventScroll:true});
  });
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const positions = new Map();
  let expanded = false, front = 30, resizeFrame = 0, revision = 0;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const elevate = item => { item.style.zIndex = String(++front); };
  function place(item, box) {
    item.style.left = `${box.x}px`;
    item.style.top = `${box.y}px`;
    item.style.width = `${box.w}px`;
    item.style.height = `${box.h}px`;
  }
  function arrange(animate) {
    const width = stage.clientWidth;
    const baseHeight = Math.max(640, window.innerHeight);
    stage.style.height = `${baseHeight}px`;
    folder.style.top = `${baseHeight / 2}px`;
    const sr = stage.getBoundingClientRect(), fr = folder.getBoundingClientRect();
    const obstacle = {x:fr.left-sr.left,y:fr.top-sr.top,w:fr.width,h:fr.height};
    const ratios = previews.map(item => {
      const image = item.querySelector('img');
      return Number(image.getAttribute('width')) / Number(image.getAttribute('height'));
    });
    const layout = archiveLayout(width, baseHeight, ratios, obstacle);
    stage.style.height = `${Math.ceil(layout.height)}px`;
    if (width > 640) folder.style.top = `${layout.height / 2}px`;
    stage.style.setProperty('--archive-hint-top', `${width<=640?layout.height-40:layout.height/2+fr.height/2-24}px`);
    const centre = {x:width/2,y:(width<=640?baseHeight:layout.height)/2-24};
    previews.forEach((item, index) => {
      const box = layout.cards[index];
      const previous = positions.get(item);
      previous?.animation?.cancel();
      const state = {...box, home:{...box}, animation:null, dragging:null};
      positions.set(item,state);place(item,box);elevate(item);
      if (animate && !reduce.matches && item.animate) {
        state.animation = item.animate([
          {translate:`${centre.x-box.x-box.w/2}px ${centre.y-box.y-box.h/2}px`,scale:'.3',opacity:0},
          {translate:'0px 0px',scale:'1',opacity:1}
        ],{duration:720,delay:index*70,easing:'cubic-bezier(.22,1.22,.36,1)',fill:'backwards'});
        const animation = state.animation;
        animation.finished.then(() => {
          if (state.animation === animation) {animation.cancel();state.animation=null;}
        }).catch(()=>{});
      }
    });
  }
  function setOpen(open, restoreFocus = false) {
    if (expanded === open) return;
    expanded = open;
    const stamp = ++revision;
    folder.setAttribute('aria-expanded', String(open));
    stage.classList.toggle('is-open',open);
    layer.inert = !open;layer.setAttribute('aria-hidden',String(!open));
    hint.classList.remove('is-explored');
    if (open) {
      arrange(true);
      hint.textContent = 'Click to view · Drag to rearrange';
    } else {
      const centre = {x:stage.clientWidth/2,y:parseFloat(folder.style.top)||stage.clientHeight/2};
      const closing = [];
      previews.forEach((item,index) => {
        const state = positions.get(item);
        state?.animation?.cancel();
        item.classList.remove('is-dragging');
        if (state) state.dragging = null;
        if (state && item.animate && !reduce.matches) {
          state.animation = item.animate([
            {translate:'0px 0px',scale:'1',opacity:1},
            {translate:`${centre.x-state.x-state.w/2}px ${centre.y-state.y-state.h/2}px`,scale:'.3',opacity:0}
          ],{duration:340,delay:(previews.length-1-index)*30,easing:'cubic-bezier(.45,0,.7,1)',fill:'backwards'});
          closing.push(state.animation.finished.catch(()=>{}));
        }
      });
      hint.textContent = 'A few more things I’ve made. Click to explore.';
      const restore = () => {
        if (!expanded && stamp === revision) {stage.style.removeProperty('height');folder.style.removeProperty('top');}
      };
      if (closing.length) Promise.all(closing).then(restore); else restore();
      if (restoreFocus) folder.focus({preventScroll:true});
    }
  }
  const flap = folder.querySelector('.folder-front');
  folder.addEventListener('pointermove',event=>{
    if (!flap || reduce.matches) return;
    const rect=flap.getBoundingClientRect();
    flap.style.setProperty('--light-x', `${clamp((event.clientX-rect.left)/rect.width*100,0,100)}%`);
    flap.style.setProperty('--light-y', `${clamp((event.clientY-rect.top)/rect.height*100,0,100)}%`);
  });
  folder.addEventListener('click',()=>setOpen(!expanded));
  folder.addEventListener('pointerdown',()=>folder.classList.add('is-pressed'));
  ['pointerup','pointercancel','pointerleave'].forEach(name=>folder.addEventListener(name,()=>folder.classList.remove('is-pressed')));
  previews.forEach(item => {
    item.addEventListener('dragstart',event=>event.preventDefault());
    item.addEventListener('pointerenter',()=>hint.classList.add('is-explored'));
    item.addEventListener('focus',()=>elevate(item));
    item.addEventListener('click',event=>{
      elevate(item);
      if (expanded && (!positions.get(item)?.wasDragged || event.detail===0)) showPreview(item);
    });
    item.addEventListener('pointerdown',event=>{
      if (!expanded || event.button!==0) return;
      const state=positions.get(item);if(!state)return;
      state.animation?.finish();elevate(item);
      state.wasDragged=false;
      state.dragging={pointer:event.pointerId,x:event.clientX,y:event.clientY,left:state.x,top:state.y};
      item.classList.add('is-dragging');item.setPointerCapture(event.pointerId);
      item.focus({preventScroll:true});
    });
    item.addEventListener('pointermove',event=>{
      const state=positions.get(item), drag=state?.dragging;
      if(!drag||drag.pointer!==event.pointerId)return;
      if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>5)state.wasDragged=true;
      state.x=clamp(drag.left+event.clientX-drag.x,16,stage.clientWidth-state.w-16);
      state.y=clamp(drag.top+event.clientY-drag.y,16,stage.clientHeight-state.h-16);
      place(item,state);
    });
    const release=()=>{const state=positions.get(item);if(state)state.dragging=null;item.classList.remove('is-dragging');};
    ['pointerup','pointercancel','lostpointercapture'].forEach(name=>item.addEventListener(name,release));
    item.addEventListener('keydown',event=>{
      const state=positions.get(item);if(!state||!expanded)return;
      const deltas={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      if(event.key==='Home') {event.preventDefault();Object.assign(state,state.home);place(item,state);return;}
      if(!deltas[event.key])return;
      event.preventDefault();state.animation?.finish();elevate(item);
      const [x,y]=deltas[event.key],step=event.shiftKey?40:16;
      state.x=clamp(state.x+x*step,16,stage.clientWidth-state.w-16);
      state.y=clamp(state.y+y*step,16,stage.clientHeight-state.h-16);
      place(item,state);
    });
  });
  document.addEventListener('keydown',event=>{if(expanded&&!popup.open&&event.key==='Escape')setOpen(false,true);});
  document.addEventListener('click',event=>{
    if(popup.open||event.target.closest('.archive-popup'))return;
    if(expanded&&!event.target.closest('.archive-item, .archive-folder-button'))setOpen(false);
  });
  window.addEventListener('resize',()=>{
    if(!expanded||resizeFrame)return;
    resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;arrange(false);});
  });
})();
