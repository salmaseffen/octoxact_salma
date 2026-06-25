const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const app = express();
const port = process.env.PORT || 3000;
const dataDir = path.join(__dirname, 'data');
const uploadsDir = path.join(__dirname, 'uploads');
const dbFile = path.join(dataDir, 'octoxact-db.json');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }
});

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

function loadDb() {
  try {
    if (!fs.existsSync(dbFile)) {
      return { articles: [], history: [], nextHistoryId: 1 };
    }
    const raw = fs.readFileSync(dbFile, 'utf-8');
    const db = JSON.parse(raw);
    // Normalize legacy photoUrl entries that include an `/api` prefix for uploads
    let changed = false;
    if (Array.isArray(db.articles)) {
      for (const art of db.articles) {
        if (art && typeof art.photoUrl === 'string' && art.photoUrl.startsWith('/api/uploads')) {
          art.photoUrl = art.photoUrl.replace(/^\/api/, '');
          changed = true;
        }
      }
    }
    if (changed) {
      try {
        fs.writeFileSync(dbFile, JSON.stringify(db, null, 2), 'utf-8');
      } catch (err) {
        console.error('Failed to persist normalized DB:', err);
      }
    }
    return db;
  } catch (err) {
    console.error('Failed to load database file:', err);
    return { articles: [], history: [], nextHistoryId: 1 };
  }
}

function saveDb(db) {
  try {
    fs.writeFileSync(dbFile, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save database file:', err);
    throw err;
  }
}

app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));
app.use('/uploads', express.static(uploadsDir));

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', databaseFile: dbFile });
});

app.get('/api/articles', (req, res) => {
  const db = loadDb();
  res.json(db.articles || []);
});

app.post('/api/articles', (req, res) => {
  const articles = Array.isArray(req.body.articles) ? req.body.articles : [];
  if (!articles.length) {
    return res.status(400).json({ error: 'Expected an articles array in the request body.' });
  }

  const db = loadDb();
  const existing = db.articles.reduce((map, article) => {
    map[article.itemCode] = article;
    return map;
  }, {});

  for (const article of articles) {
    const current = existing[article.itemCode];
    const isFreshSapRow =
      Number(article.octoCount ?? 0) === 0 &&
      (article.confidence === null || article.confidence === undefined) &&
      (article.status === undefined || article.status === 'NEW') &&
      (!article.photoUrl || article.photoUrl === 'assets/img/placeholder.png');

    existing[article.itemCode] = {
      itemCode: article.itemCode,
      description: article.description ?? current?.description ?? '',
      whsCode: article.whsCode ?? current?.whsCode ?? 'ENT-01',
      sapStock: Number(article.sapStock ?? current?.sapStock ?? 0),
      octoCount: isFreshSapRow && current ? Number(current.octoCount ?? 0) : Number(article.octoCount ?? current?.octoCount ?? 0),
      confidence: isFreshSapRow && current ? current.confidence ?? null : article.confidence ?? current?.confidence ?? null,
      confidenceRate: isFreshSapRow && current ? current.confidenceRate ?? null : article.confidenceRate ?? current?.confidenceRate ?? null,
      photoUrl: isFreshSapRow && current ? current.photoUrl ?? 'assets/img/placeholder.png' : article.photoUrl ?? current?.photoUrl ?? 'assets/img/placeholder.png',
      status: isFreshSapRow && current ? current.status ?? 'NEW' : article.status ?? current?.status ?? 'NEW',
      countDate: article.countDate ?? current?.countDate ?? '',
      site: article.site ?? current?.site ?? '',
      zone: article.zone ?? current?.zone ?? '',
      warehouse: article.warehouse ?? current?.warehouse ?? article.whsCode ?? 'ENT-01',
      user: article.user ?? current?.user ?? '',
      category: article.category ?? current?.category ?? ''
    };
  }

  db.articles = Object.values(existing);
  saveDb(db);

  res.json({ success: true, saved: db.articles.length });
});

app.put('/api/articles/:itemCode', (req, res) => {
  const itemCode = req.params.itemCode;
  const db = loadDb();
  const index = db.articles.findIndex((article) => article.itemCode === itemCode);
  if (index === -1) {
    return res.status(404).json({ error: 'Article not found.' });
  }

  const existing = db.articles[index];
  db.articles[index] = {
    ...existing,
    ...req.body,
    itemCode: existing.itemCode,
    sapStock: req.body.sapStock !== undefined ? Number(req.body.sapStock) : existing.sapStock,
    octoCount: req.body.octoCount !== undefined ? Number(req.body.octoCount) : existing.octoCount,
    confidence: req.body.confidence !== undefined ? req.body.confidence : existing.confidence,
    confidenceRate: req.body.confidenceRate !== undefined ? Number(req.body.confidenceRate) : existing.confidenceRate,
    status: req.body.status ?? existing.status,
    photoUrl: req.body.photoUrl ?? existing.photoUrl,
    description: req.body.description ?? existing.description,
    whsCode: req.body.whsCode ?? existing.whsCode,
    countDate: req.body.countDate ?? existing.countDate,
    site: req.body.site ?? existing.site,
    zone: req.body.zone ?? existing.zone,
    warehouse: req.body.warehouse ?? existing.warehouse,
    user: req.body.user ?? existing.user,
    category: req.body.category ?? existing.category
  };

  saveDb(db);
  res.json({ success: true, updated: 1 });
});

app.delete('/api/articles', (req, res) => {
  const db = loadDb();
  db.articles = [];
  saveDb(db);
  res.json({ success: true, deleted: 0 });
});

app.post('/api/history', (req, res) => {
  const { itemCode, description, count, confidence } = req.body;
  if (!itemCode || count === undefined || count === null) {
    return res.status(400).json({ error: 'itemCode and count are required.' });
  }

  const db = loadDb();
  const entry = {
    id: db.nextHistoryId || 1,
    itemCode,
    description: description ?? '',
    count: Number(count),
    confidence: confidence ?? null,
    date: new Date().toISOString()
  };

  db.history = db.history || [];
  db.history.unshift(entry);
  db.nextHistoryId = (db.nextHistoryId || 1) + 1;
  saveDb(db);

  res.json({ success: true, id: entry.id });
});

app.post('/api/upload', upload.single('file'), (req, res) => {
  const itemCode = req.body.itemCode;
  let fileName;
  let buffer;

  if (req.file) {
    fileName = req.file.originalname;
    buffer = req.file.buffer;
  } else {
    const { fileName: bodyFileName, fileData } = req.body;
    if (!itemCode || !bodyFileName || !fileData) {
      return res.status(400).json({ error: 'itemCode, fileName, and fileData are required.' });
    }

    const matches = /^data:(.+);base64,(.+)$/.exec(fileData);
    if (!matches) {
      return res.status(400).json({ error: 'Invalid fileData format.' });
    }

    fileName = bodyFileName;
    buffer = Buffer.from(matches[2], 'base64');
  }

  if (!itemCode || !fileName || !buffer) {
    return res.status(400).json({ error: 'Missing upload data.' });
  }

  const extension = path.extname(fileName) || '.png';
  const safeName = `${itemCode}-${Date.now()}${extension}`.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = path.join(uploadsDir, safeName);

  try {
    fs.writeFileSync(filePath, buffer);
  } catch (err) {
    console.error('Failed to save uploaded file:', err);
    return res.status(500).json({ error: 'Failed to store uploaded file.' });
  }

  const url = `/uploads/${safeName}`;
  res.json({ success: true, url });
});

app.get('/api/history', (req, res) => {
  const db = loadDb();
  res.json(db.history || []);
});

app.delete('/api/history', (req, res) => {
  const db = loadDb();
  db.history = [];
  saveDb(db);
  res.json({ success: true, deleted: 0 });
});

app.listen(port, () => {
  console.log(`Backend API running on http://localhost:${port}`);
});
