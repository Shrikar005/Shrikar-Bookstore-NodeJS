const axios = require('axios');
const BASE = 'http://localhost:3000';

async function getAllBooks(callback) {
  try {
    const resp = await axios.get(`${BASE}/books`);
    callback(null, resp.data);
  } catch (err) {
    callback(err);
  }
}

function searchByISBN(isbn) {
  return new Promise((resolve, reject) => {
    axios.get(`${BASE}/books/isbn/${isbn}`)
      .then(resp => resolve(resp.data))
      .catch(err => reject(err));
  });
}

async function searchByAuthor(author) {
  const resp = await axios.get(`${BASE}/books/author/${author}`);
  return resp.data;
}

async function searchByTitle(title) {
  const resp = await axios.get(`${BASE}/books/title/${title}`);
  return resp.data;
}

async function demo() {
  console.log('--- Demo client ---');
  getAllBooks((err, data) => {
    if (err) console.error(err); else console.log('All books count:', data.length);
  });
  try {
    const byISBN = await searchByISBN('9780140449136');
    console.log('By ISBN:', byISBN.title);
    const byAuthor = await searchByAuthor('Homer');
    console.log('By Author count:', byAuthor.length);
    const byTitle = await searchByTitle('Lord');
    console.log('By Title count:', byTitle.length);
  } catch (err) { console.error(err.message); }
}

if (require.main === module) demo();
