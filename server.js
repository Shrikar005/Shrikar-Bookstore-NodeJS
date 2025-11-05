const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
app.use(bodyParser.json());

const SECRET = 'replace_this_with_a_strong_secret_in_production';
const BOOKS_FILE = path.join(__dirname, 'books.json');

function readBooks() {
  try { return JSON.parse(fs.readFileSync(BOOKS_FILE, 'utf8')); }
  catch (e) { return []; }
}
function writeBooks(books) {
  fs.writeFileSync(BOOKS_FILE, JSON.stringify(books, null, 2), 'utf8');
}

const users = {};

function authMiddleware(req, res, next) {
  const auth = req.headers['authorization'];
  if (!auth) return res.status(401).json({ message: 'Authorization header missing' });
  const token = auth.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Token missing' });
  try {
    const payload = jwt.verify(token, SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

app.get('/books', (req, res) => res.json(readBooks()));
app.get('/books/isbn/:isbn', (req, res) => {
  const book = readBooks().find(b => b.isbn === req.params.isbn);
  if (!book) return res.status(404).json({ message: 'Book not found' });
  res.json(book);
});
app.get('/books/author/:author', (req, res) => {
  const found = readBooks().filter(b => b.author.toLowerCase().includes(req.params.author.toLowerCase()));
  res.json(found);
});
app.get('/books/title/:title', (req, res) => {
  const found = readBooks().filter(b => b.title.toLowerCase().includes(req.params.title.toLowerCase()));
  res.json(found);
});
app.get('/books/:isbn/review', (req, res) => {
  const book = readBooks().find(b => b.isbn === req.params.isbn);
  if (!book) return res.status(404).json({ message: 'Book not found' });
  res.json(book.reviews || {});
});

app.post('/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ message: 'username and password required' });
  if (users[username]) return res.status(400).json({ message: 'Username already exists' });
  const hash = await bcrypt.hash(password, 10);
  const id = uuidv4();
  users[username] = { id, username, passwordHash: hash };
  res.json({ message: 'Registered successfully', user: { id, username } });
});

app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = users[username];
  if (!user) return res.status(400).json({ message: 'Invalid credentials' });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(400).json({ message: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, username: user.username }, SECRET, { expiresIn: '2h' });
  res.json({ message: 'Login successful', token });
});

app.put('/books/:isbn/review', authMiddleware, (req, res) => {
  const books = readBooks();
  const idx = books.findIndex(b => b.isbn === req.params.isbn);
  if (idx === -1) return res.status(404).json({ message: 'Book not found' });
  const { review } = req.body;
  if (!review) return res.status(400).json({ message: 'Review text required' });
  if (!books[idx].reviews) books[idx].reviews = {};
  books[idx].reviews[req.user.username] = review;
  writeBooks(books);
  res.json({ message: 'Review added/updated', reviews: books[idx].reviews });
});

app.delete('/books/:isbn/review', authMiddleware, (req, res) => {
  const books = readBooks();
  const idx = books.findIndex(b => b.isbn === req.params.isbn);
  if (idx === -1) return res.status(404).json({ message: 'Book not found' });
  if (!books[idx].reviews[req.user.username]) return res.status(404).json({ message: 'Review by this user not found' });
  delete books[idx].reviews[req.user.username];
  writeBooks(books);
  res.json({ message: 'Review deleted', reviews: books[idx].reviews });
});

app.get('/health', (req, res) => res.json({ ok: true }));

app.listen(3000, () => console.log('Server running at http://localhost:3000'));
