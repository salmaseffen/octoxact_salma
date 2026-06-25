const http = require('http');
http.get('http://localhost:4200/api/articles', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    try {
      const articles = JSON.parse(data);
      console.log('Got', articles.length, 'articles');
      articles.forEach((a, i) => console.log(i + 1, a.itemCode, '->', a.photoUrl));
    } catch (e) { console.error('Parse error', e); }
  });
}).on('error', err => console.error('ERR', err.message));
