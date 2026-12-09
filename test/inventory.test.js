const test = require('node:test');
const assert = require('node:assert/strict');

const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return {
    id: 7,
    sku: 'STP-007',
    name: 'Test Product',
    category: 'Test',
    unit: 'each',
    hsn: '1006',
    price: 100,
    stock,
    reserved,
    reorderLevel: 2
  };
}

function lineItem(qty) {
  // Match the fields placed on each order line in routes/orders.js.
  return { id: 7, sku: 'STP-007', name: 'Test Product', hsn: '1006', price: 100, qty };
}

test('CURRENT BEHAVIOUR: inventory.check allows buying exactly one remaining sellable unit', () => {
  const result = inventory.check([product(1, 0)], [lineItem(1)]);

  assert.deepEqual(result, { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantity greater than one remaining unit', () => {
  const result = inventory.check([product(1, 0)], [lineItem(2)]);

  assert.equal(result.ok, false);
  assert.equal(result.msg, 'Test Product is out of stock (1 sellable available)');
});

test('CURRENT BEHAVIOUR: inventory.check accepts a zero quantity when called directly', () => {
  const result = inventory.check([product(1, 0)], [lineItem(0)]);

  assert.deepEqual(result, { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check allows the one unit left after reservations', () => {
  const result = inventory.check([product(4, 3)], [lineItem(1)]);

  assert.deepEqual(result, { ok: true });
});

test('CURRENT BEHAVIOUR: reserve then cancel on a pending order restores stock once', () => {
  const item = lineItem(2);
  const db = {
    products: [product(10, 3)],
    orders: [{
      id: 1001,
      date: '15/03/2022',
      customer: 'Walk-in',
      customerId: null,
      paymentMode: 'cash',
      status: 'pending',
      items: [item],
      coupon: '',
      subtotal: 200,
      discount: 0,
      tax: 10,
      total: 210
    }]
  };

  const before = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  inventory.reserve(db.products, [item]);
  const afterReserve = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  const cancelled = orders.cancel(db, 1001, 'Test cancellation');
  const afterCancel = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  const secondCancel = orders.cancel(db, 1001, 'Repeat cancellation');

  assert.deepEqual(before, { stock: 10, reserved: 3 });
  assert.deepEqual(afterReserve, { stock: 8, reserved: 3 });
  assert.equal(cancelled.ok, true);
  assert.deepEqual(afterCancel, { stock: 10, reserved: 3 });
  assert.equal(secondCancel.ok, false);
  assert.deepEqual(
    { stock: db.products[0].stock, reserved: db.products[0].reserved },
    afterCancel
  );
});

test('FIX EXPECTATION: inventory.check allows exactly sellable quantity and rejects more', () => {
  assert.deepEqual(inventory.check([product(1, 0)], [lineItem(1)]), { ok: true });
  assert.equal(inventory.check([product(1, 0)], [lineItem(2)]).ok, false);
  assert.deepEqual(inventory.check([product(4, 3)], [lineItem(1)]), { ok: true });
  assert.equal(inventory.check([product(4, 3)], [lineItem(2)]).ok, false);
  assert.equal(inventory.check([product(3, 1)], [lineItem(1), lineItem(2)]).ok, false);
  assert.deepEqual(inventory.check([product(3, 1)], [lineItem(1), lineItem(1)]), { ok: true });
});

test('FIX EXPECTATION: cancelling a reserved pending order restores physical stock exactly once', () => {
  const item = lineItem(2);
  const db = {
    products: [product(10, 3)],
    orders: [{
      id: 1001,
      date: '15/03/2022',
      customer: 'Walk-in',
      customerId: null,
      paymentMode: 'cash',
      status: 'pending',
      items: [item],
      coupon: '',
      subtotal: 200,
      discount: 0,
      tax: 10,
      total: 210
    }]
  };

  const before = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  inventory.reserve(db.products, [item]);
  const afterReserve = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  const cancelled = orders.cancel(db, 1001, 'Test cancellation');
  const afterCancel = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  const secondCancel = orders.cancel(db, 1001, 'Repeat cancellation');

  assert.deepEqual(before, { stock: 10, reserved: 3 });
  assert.deepEqual(afterReserve, { stock: 8, reserved: 3 });
  assert.equal(cancelled.ok, true);
  assert.deepEqual(afterCancel, { stock: 10, reserved: 3 });
  assert.equal(secondCancel.ok, false);
  assert.deepEqual(
    { stock: db.products[0].stock, reserved: db.products[0].reserved },
    afterCancel
  );
});
