const test = require('node:test');
const assert = require('node:assert/strict');

const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 15, date: '15/03/2022' },
      { id: 30, date: '30/01/2022' },
      { id: 28, date: '28/12/2021' }
    ]
  };
}

function ledgerDb() {
  return {
    nextSettlementId: 505,
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: []
  };
}

test('CURRENT BEHAVIOUR: orders.list sorts DD/MM/YYYY dates newest first chronologically', () => {
  const result = orders.list(orderDb());
  assert.deepEqual(result.map(order => order.date), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('CURRENT BEHAVIOUR: orders.list from YYYY-MM-DD filter excludes prior year dates', () => {
  const result = orders.list(orderDb(), { from: '2022-01-01' });
  assert.deepEqual(result.map(order => order.date), [
    '15/03/2022', '30/01/2022'
  ]);
});

test('CURRENT BEHAVIOUR: orders.list to YYYY-MM-DD filter includes all dates through the end date', () => {
  const result = orders.list(orderDb(), { to: '2022-02-01' });
  assert.deepEqual(result.map(order => order.date), [
    '30/01/2022', '28/12/2021'
  ]);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey returns sortable keys for picker and slash dates', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: ledger.recordSettlement with numeric 500 updates Meera to ₹732.01', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, 500, 'upi', 'Part payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.equal(result.settlement.id, 505);
  assert.equal(db.settlements[0], result.settlement);
});

test('CURRENT BEHAVIOUR: ledger.recordSettlement with string "500" updates totals numerically', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'Part payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: ledger.recordSettlement rejects zero without changing customer totals', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, 0, 'upi', '');

  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: ledger.recordSettlement rejects negative amount without changing customer totals', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, -500, 'upi', '');

  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: ledger.recordSettlement rejects non-numeric string without mutation', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, 'abc', 'upi', '');

  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('FIX EXPECTATION: orders.list sorts newest first and filters picker dates inclusively', () => {
  const db = orderDb();
  assert.deepEqual(orders.list(db).map(order => order.date), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
  assert.deepEqual(orders.list(db, { from: '2022-01-01' }).map(order => order.date), [
    '15/03/2022', '30/01/2022'
  ]);
  assert.deepEqual(orders.list(db, { to: '2022-02-01' }).map(order => order.date), [
    '30/01/2022', '28/12/2021'
  ]);
});

test('FIX EXPECTATION: dates.normalizeDateKey returns a chronological key for either date format', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
});

test('FIX EXPECTATION: dates.getFiscalYear still handles slash and picker dates', () => {
  assert.equal(dates.getFiscalYear('15/06/2023'), 'FY23-24');
  assert.equal(dates.getFiscalYear('2022-01-15'), 'FY21-22');
});

test('FIX EXPECTATION: ledger.recordSettlement converts JSON string amount to number', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'Part payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('FIX EXPECTATION: ledger.recordSettlement rejects zero, negative and non-numeric amounts', () => {
  for (const amount of [0, -500, 'abc', NaN, Infinity]) {
    const db = ledgerDb();
    const result = ledger.recordSettlement(db, 1, amount, 'upi', '');

    assert.equal(result.ok, false, `amount ${String(amount)} should be rejected`);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
  }
});
