import { useEffect, useState } from 'react';
import BookCard from './BookCard.jsx';
import { API_URL, toList } from '../api.js';

export default function BookGrid({ genreId, search }) {
  const [books, setBooks] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | error | ready

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (genreId) params.set('genreId', genreId);
    if (search) params.set('search', search);

    setStatus('loading');
    fetch(`${API_URL}/books?${params}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return res.json();
      })
      .then((json) => {
        setBooks(toList(json));
        setStatus('ready');
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setStatus('error');
      });

    return () => controller.abort();
  }, [genreId, search]);

  if (status === 'loading') return <p className="state">Loading books...</p>;
  if (status === 'error')
    return <p className="state state--error">Could not load books. Is the API running?</p>;
  if (books.length === 0) return <p className="state">No books found.</p>;

  return (
    <div className="book-grid">
      {books.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </div>
  );
}
