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

  function buildMessage(rawItems, details) {
    const items = mergeDuplicateItems(rawItems);
    const safeDetails = details || {};
    const totalBoxes = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + ((Number(item.product && item.product.price) || 0) * item.quantity), 0);

    const customerLines = [
      '• Name: ' + (clean(safeDetails.name) || 'Not provided'),
      '• Phone: ' + (clean(safeDetails.phone) || 'Not provided'),
      clean(safeDetails.region) ? '• Zone: ' + clean(safeDetails.region) : '',
      '• Address: ' + formatAddress(safeDetails),
      '• Type: ' + (clean(safeDetails.addressType) || 'Home'),
      clean(safeDetails.notes) ? '• Notes: ' + clean(safeDetails.notes) : ''
    ].filter(Boolean);

    const itemBlocks = items.map(formatItemLine);

    return [
      "Hello Délisse! I'd like to place a tiramisu order 🍰",
      '',
      '*Customer Details:*',
      ...customerLines,
      '',
      `*Order Items (${totalBoxes} ${totalBoxes === 1 ? 'box' : 'boxes'}):*`,
      ...itemBlocks,
      '',
      subtotal > 0 ? `*Estimated Subtotal: ₹${subtotal.toLocaleString('en-IN')}*` : '',
      'Please confirm order availability & Pune / PCMC delivery timing. 🍰'
    ].filter(line => line !== undefined && line !== null && !(line === '' && false)).join('\n');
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
