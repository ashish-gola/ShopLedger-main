const test = require('node:test');
const assert = require('node:assert/strict');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function line(name, hsn, price, qty, gstRate) {
  return { name, hsn, price, qty, gstRate };
}

const scenarios = [
  {
    name: 'CURRENT BEHAVIOUR: #1001 invoice figures for 5% and 18% lines without coupon',
    id: 1001,
    coupon: '',
    items: [line('Assam CTC Masala Chai 250g', '0902', 140, 2, 18), line('Unpolished Toor Dal 1kg', '0713', 165, 2, 5)],
    invoiceExpected: { subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9, gst: [18, 5] },
    checkoutExpected: { subtotal: 610, discount: 0, tax: 66.9, total: 676.9 }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1002 invoice figures with SAVE10',
    id: 1002,
    coupon: 'SAVE10',
    items: [line('Indrayani Basmati Rice 5kg', '1006', 640, 1, 5), line('Cold-Pressed Sunflower Oil 1L', '1512', 190, 2, 5)],
    invoiceExpected: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9, gst: [5, 5] },
    checkoutExpected: { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9 }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1004 invoice applies the SAVE10 ₹150 cap before tax',
    id: 1004,
    coupon: 'SAVE10',
    items: [line('Cold-Pressed Groundnut Oil 5L', '1508', 1120, 2, 5)],
    invoiceExpected: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5, gst: [5] },
    checkoutExpected: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008 invoice figures for all 18% lines without coupon',
    id: 1008,
    coupon: '',
    items: [line('Assam CTC Masala Chai 250g', '0902', 140, 1, 18), line('Kokum Sherbet Concentrate 750ml', '2106', 180, 2, 18)],
    invoiceExpected: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590, gst: [18, 18] },
    checkoutExpected: { subtotal: 500, discount: 0, tax: 90, total: 590 }
  }
];

for (const scenario of scenarios) {
  test(scenario.name, () => {
    const order = { id: scenario.id, coupon: scenario.coupon, items: scenario.items };
    const actualInvoice = invoice.computeInvoiceFigures(order);
    const checkout = pricing.computeTotals(scenario.items, scenario.coupon);

    assert.deepEqual({
      subtotal: actualInvoice.subtotal,
      discount: actualInvoice.discount,
      tax: actualInvoice.tax,
      cgst: actualInvoice.cgst,
      sgst: actualInvoice.sgst,
      total: actualInvoice.total,
      gst: actualInvoice.rows.map(row => row.gstPercent)
    }, scenario.invoiceExpected);
    assert.deepEqual({
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      total: checkout.total
    }, scenario.checkoutExpected);
  });
}

test('INVOICE FIX: invoice figures match checkout GST slabs and capped discounts', () => {
  for (const scenario of scenarios) {
    // Saved order lines contain HSN but do not persist gstRate.
    const savedItems = scenario.items.map(({ gstRate, ...item }) => item);
    const invoiceFigures = invoice.computeInvoiceFigures({
      id: scenario.id,
      coupon: scenario.coupon,
      items: savedItems
    });
    const checkoutFigures = pricing.computeTotals(savedItems, scenario.coupon);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      rows: invoiceFigures.rows.map(row => ({ gstPercent: row.gstPercent, lineTax: row.lineTax }))
    }, {
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      cgst: checkoutFigures.cgst,
      sgst: checkoutFigures.sgst,
      total: checkoutFigures.total,
      rows: checkoutFigures.lines.map(line => ({ gstPercent: line.gstPercent, lineTax: line.tax }))
    }, `order #${scenario.id}`);
  }
});
