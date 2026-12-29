(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DelisseOrder = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const clean = value => String(value ?? '').replace(/[\r\n]+/g, ' ').trim();

  function formatAddress(details) {
    return ['building', 'area', 'landmark', 'city', 'state', 'pin']
      .map(key => clean(details && details[key]))
      .filter(Boolean)
      .join(', ') + ', India';
  }

  function mergeDuplicateItems(items) {
    const merged = new Map();
    (Array.isArray(items) ? items : []).forEach(item => {
      if (!item || !item.product) return;
      const qty = Math.max(0, Number(item.quantity) || 0);
      if (!qty) return;
      const key = [
        item.product.id,
        clean(item.product.size),
        clean(item.flavour || 'Classic'),
        clean(item.dietary || 'Veg (Eggless)'),
        clean(item.coffee || ''),
        clean(item.sweetness || ''),
        clean(item.topping || ''),
        clean(item.customNote || '')
      ].join('|');

      if (merged.has(key)) {
        merged.get(key).quantity += qty;
      } else {
        merged.set(key, { ...item, quantity: qty });
      }
    });
    return Array.from(merged.values());
  }

  function formatItemLine(item) {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const name = clean(item.product && item.product.name);
    const size = clean(item.product && item.product.size);
    const unitPrice = Number(item.product && item.product.price) || 0;
    const totalPrice = unitPrice * qty;

    const specs = [clean(item.flavour), clean(item.dietary)].filter(Boolean);
    const prep = [clean(item.coffee), clean(item.sweetness), clean(item.topping)].filter(Boolean);
    const note = clean(item.customNote);

    const lines = [];
    const headerPrice = unitPrice > 0
      ? (qty > 1
          ? ` — ₹${unitPrice.toLocaleString('en-IN')} × ${qty} = ₹${totalPrice.toLocaleString('en-IN')}`
          : ` — ₹${totalPrice.toLocaleString('en-IN')}`)
      : '';
    lines.push(`• ${qty} × ${name}${size ? ` (${size})` : ''}${headerPrice}`);
    if (specs.length) lines.push(`   ◦ Choice: ${specs.join(' · ')}`);
    if (prep.length) lines.push(`   ◦ Prep: ${prep.join(' · ')}`);
    if (note) lines.push(`   ◦ Note: "${note}"`);
    return lines.join('\n');
  }

  function formatDeliveryDate(rawDate) {
    const val = clean(rawDate);
    if (!val) return 'Not specified';
    const match = val.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return val;
    const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (Number.isNaN(d.getTime())) return val;
    return d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  function buildMessage(rawItems, details) {
    const items = mergeDuplicateItems(rawItems);
    const safeDetails = details || {};
    const totalBoxes = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + ((Number(item.product && item.product.price) || 0) * item.quantity), 0);

    const scheduleLines = [
      clean(safeDetails.orderType) ? '• Order Type: ' + clean(safeDetails.orderType) : '',
      clean(safeDetails.occasion) ? '• Occasion: ' + clean(safeDetails.occasion) : '',
      '• Date: ' + formatDeliveryDate(safeDetails.deliveryDate),
      '• Time Slot: ' + (clean(safeDetails.deliverySlot) || 'Not specified')
    ].filter(Boolean);

    const customerLines = [
      '• Name: ' + (clean(safeDetails.name) || 'Not provided'),
      '• Phone: ' + (clean(safeDetails.phone) || 'Not provided'),
      clean(safeDetails.region) ? '• Zone: ' + clean(safeDetails.region) : '',
      '• Address: ' + formatAddress(safeDetails),
      '• Type: ' + (clean(safeDetails.addressType) || 'Home'),
      clean(safeDetails.notes) ? '• Note: ' + clean(safeDetails.notes) : ''
    ].filter(Boolean);

    const itemBlocks = items.map(formatItemLine);

    return [
      '*New Délisse Tiramisu Order* 🍰',
      '',
      '*Delivery Schedule:*',
      ...scheduleLines,
      '',
      '*Customer Details:*',
      ...customerLines,
      '',
      `*Order Items (${totalBoxes} ${totalBoxes === 1 ? 'box' : 'boxes'}):*`,
      ...itemBlocks,
      '',
      subtotal > 0 ? `*Estimated Subtotal: ₹${subtotal.toLocaleString('en-IN')}*` : '',
      '_(Delivery charges extra · Freshly made to order, 4–6 hrs advance notice)_',
      '',
      'Please confirm availability for this delivery slot. 🍰'
    ].filter(line => line !== undefined && line !== null).join('\n');
  }

  function buildB2BMessage(data) {
    const d = data || {};
    const lines = [
      "Hello Délisse! I'd like to connect for B2B / Catering 🍰",
      '',
      '*Enquiry Details:*',
      `• Name: ${clean(d.name)}`,
      `• Phone: ${clean(d.phone)}`,
      `• Segment: ${clean(d.segment)}`,
      `• Business / Event: ${clean(d.company)}`,
      `• Dietary: ${clean(d.dietary)}`,
      `• Location: ${clean(d.location)}`,
      clean(d.notes) ? `• Servings / Notes: ${clean(d.notes)}` : ''
    ].filter(Boolean);
    lines.push('', 'Looking forward to hearing from Délisse! 🍰');
    return lines.join('\n');
  }

  return { formatAddress, mergeDuplicateItems, formatItemLine, buildMessage, buildB2BMessage };
});
