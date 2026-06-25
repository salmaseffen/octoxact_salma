const http = require('http');
const payload = JSON.stringify({ itemCode: 'TEST', fileName: 'test.png', fileData: 'data:image/png;base64,' + Buffer.from('test').toString('base64') });
const opts = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/upload',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload)
  }
};

const req = http.request(opts, res => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('STATUS', res.statusCode);
    console.log(data);
  });
});
req.on('error', err => {
  console.error('ERROR', err.message);
});
req.write(payload);
req.end();
