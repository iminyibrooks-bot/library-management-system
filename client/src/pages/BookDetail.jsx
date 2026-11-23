import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_URL } from '../api.js';

export default function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | error | notfound | ready

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    fetch(`${API_URL}/books/${id}`, { signal: controller.signal })
      .then((res) => {
        if (res.status === 404) {
          setStatus('notfound');
          return null;
        }
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return res.json();
      })
      .then((json) => {
        if (json) {
          setBook(json);
          setStatus('ready');
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setStatus('error');
      });
    return () => controller.abort();
  }, [id]);

  return (
    <main className="page">
      <Link to="/">&larr; Back to catalog</Link>
      {status === 'loading' && <p className="state">Loading book...</p>}
      {status === 'error' && <p className="state state--error">Could not load this book.</p>}
      {status === 'notfound' && <p className="state">Book not found.</p>}
      {status === 'ready' && (
        <article className="detail">
          <h1>{book.title}</h1>
          <p>by {book.author}</p>
          {book.genre?.name && <p>Genre: {book.genre.name}</p>}
          {book.isbn && <p>ISBN: {book.isbn}</p>}
          {book.totalCopies != null && <p>Copies: {book.totalCopies}</p>}
        </article>
      )}
    </main>
  );
}
