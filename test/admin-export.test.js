const test = require('node:test');
const assert = require('node:assert/strict');

const config = require('../config');
const app = require('../server');

const server = app.listen(0, '127.0.0.1');
const originalAdminKey = config.adminKey;

function getExport(key) {
  const address = server.address();
  const path = key === undefined
    ? '/api/admin/export'
    : '/api/admin/export?key=' + encodeURIComponent(key);

  return new Promise((resolve, reject) => {
    require('node:http').get({
      host: '127.0.0.1',
      port: address.port,
      path: path
    }, response => {
      response.resume();
      response.on('end', () => resolve(response.statusCode));
    }).on('error', reject);
  });
}

test('admin export requires an explicitly configured matching key', async () => {
  config.adminKey = undefined;
  assert.equal(await getExport(), 403);

  config.adminKey = 'test-admin-key';
  assert.equal(await getExport(), 403);
  assert.equal(await getExport('wrong-key'), 403);
  assert.equal(await getExport('test-admin-key'), 200);

  config.adminKey = originalAdminKey;
});

test.after(() => new Promise(resolve => server.close(resolve)));
