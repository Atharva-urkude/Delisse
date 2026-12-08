(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.DelisseOrder=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  const clean=value=>String(value??'').trim();
  function formatAddress(details){
    return ['building','area','landmark','city','state','pin'].map(key=>clean(details[key])).filter(Boolean).join(', ')+', India';
  }
  function formatItemLine(item){
    const parts=[];
    if(clean(item.flavour))parts.push(clean(item.flavour));
    if(clean(item.dietary))parts.push(clean(item.dietary));
    if(clean(item.coffee))parts.push(clean(item.coffee));
    if(clean(item.sweetness))parts.push(clean(item.sweetness));
    if(clean(item.topping))parts.push(clean(item.topping));
    const custom=parts.length?` [${parts.join(' · ')}]`:'';
    const note=clean(item.customNote)?` — Note: "${clean(item.customNote)}"`:'';
    const priceText=item.product && item.product.price ? ` — ₹${item.product.price} each (₹${item.product.price * item.quantity})` : '';
    return `${item.quantity} × ${item.product.name} (${item.product.size})${priceText}${custom}${note}`;
  }
  function buildMessage(items,details){
    const lines=items.map(formatItemLine);
    const subtotal=items.reduce((sum,item)=>(item.product&&item.product.price?sum+(item.product.price*item.quantity):sum),0);
    const subtotalLine=subtotal>0?`Estimated Items Subtotal: ₹${subtotal.toLocaleString('en-IN')}`:'';
    return [
      "Hello Délisse! I'd like to place an order.",
      `Name: ${clean(details.name)}`,
      `Phone: ${clean(details.phone)}`,
      clean(details.region)?`Delivery zone: ${clean(details.region)}`:'',
      `Delivery address: ${formatAddress(details)}`,
      `Address type: ${clean(details.addressType)||'Home'}`,
      clean(details.notes)?`Preferred date / notes: ${clean(details.notes)}`:'',
      '',
      ...lines,
      '',
      subtotalLine,
      'Please confirm the order, availability and location-based delivery charges.'
    ].filter(Boolean).join('\n');
  }
  return {formatAddress,formatItemLine,buildMessage};
});