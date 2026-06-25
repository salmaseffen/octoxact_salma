const http = require('http');
const url = 'http://localhost:4200/api/uploads/I00006-1781710955751.jpeg';
http.get(url, (res) => {
  console.log('STATUS', res.statusCode);
  console.log('HEADERS', res.headers);
  let data='';
  res.on('data', chunk => data += chunk.toString('base64').slice(0,200));
  res.on('end', () => console.log('BODY (truncated base64):', data));
}).on('error', (err) => console.error('ERR', err.message));
