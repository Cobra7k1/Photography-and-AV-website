// USD cents. Never use prices or quantities supplied by the browser.
export function totalCents(price,count,bundles) {
  if(!bundles) return price*count;
  const tens=Math.floor(count/10);
  const fives=Math.floor(count%10/5);
  const threes=Math.floor(count%5/3);
  const singles=count%5%3;
  return Math.round(price*(550*tens+350*fives+250*threes+100*singles)/100);
}
