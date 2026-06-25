const http = require('http');
const url = 'http://localhost:3000/api/articles';
http.get(url, (res) => {
  let data='';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log('STATUS', res.statusCode));
}).on('error', err => console.error('ERR', err.message));
