export function archiveLayout(width, height, ratios, folder) {
  const edge = 24;
  if (width <= 640) {
    const gap = 16, cardWidth = (width - edge * 2 - gap) / 2;
    const bottoms = [88, 128];
    const cards = ratios.map(ratio => {
      const column = bottoms[0] <= bottoms[1] ? 0 : 1;
      const card = { x: edge + column * (cardWidth + gap), y: bottoms[column], w: cardWidth, h: cardWidth / ratio };
      bottoms[column] += card.h + gap;
      return card;
    });
    return { cards, height: Math.max(height, ...bottoms) + 56 };
  }
  const spots = [[.29,.19],[.71,.18],[.29,.79],[.52,.85],[.10,.53],[.90,.43],[.75,.76]];
  const heights = [210,215,195,210,390,430,405];
  const fit = Math.min(1, (width - 48) / 1100, height / 850);
  const gap = Math.max(20, 36 * fit);
  const limit = box => {
    box.x = Math.max(edge, Math.min(width - edge - box.w, box.x));
    box.y = Math.max(72, Math.min(height - 40 - box.h, box.y));
  };
  const overlaps = (a,b) => Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)+gap > .1 && Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)+gap > .1;
  for (let shrink = 1; shrink >= .44; shrink -= .04) {
    const cards = ratios.map((ratio,i) => {
      const h = heights[i % heights.length] * fit * shrink, w = h * ratio;
      const [x,y] = spots[i % spots.length];
      const box = {x:x*width-w/2,y:y*height-h/2,w,h};limit(box);return box;
    });
    for (let pass = 0; pass < 100; pass++) {
      let changed = false;
      for (let i=0;i<cards.length;i++) {
        const a=cards[i];
        if (overlaps(a,folder)) {
          const candidates = [
            {x:folder.x-a.w-gap,y:a.y}, {x:folder.x+folder.w+gap,y:a.y},
            {x:a.x,y:folder.y-a.h-gap}, {x:a.x,y:folder.y+folder.h+gap}
          ].filter(p=>p.x>=edge && p.x+a.w<=width-edge && p.y>=72 && p.y+a.h<=height-40);
          candidates.sort((p,q)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(q.x-a.x,q.y-a.y));
          if(candidates.length){a.x=candidates[0].x;a.y=candidates[0].y;changed=true;}
        }
        for (let j=i+1;j<cards.length;j++) {
          const b=cards[j];if(!overlaps(a,b))continue;
          const dx=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)+gap;
          const dy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)+gap;
          if(dx<dy){const direction=a.x+a.w/2<b.x+b.w/2?-1:1;a.x+=direction*dx/2;b.x-=direction*dx/2;}
          else{const direction=a.y+a.h/2<b.y+b.h/2?-1:1;a.y+=direction*dy/2;b.y-=direction*dy/2;}
          limit(a);limit(b);changed=true;
        }
      }
      if(!changed)break;
    }
    const clear=cards.every((a,i)=>!overlaps(a,folder)&&cards.slice(i+1).every(b=>!overlaps(a,b)));
    if(clear)return {cards,height};
  }
  // When the viewport is unusually short, make room rather than clipping cards.
  return archiveLayout(width,height+160,ratios,{...folder,y:folder.y+80});
}
