import { useState } from 'react';
import BookCard from './BookCard.jsx';
import { toList } from '../api.js';
import { useApi } from '../useApi.js';

const PAGE_SIZE = 12;

// Fetches GET /books with the genreId and search filters, one page at a time.
export default function BookGrid({ genreId, search }) {
  const [page, setPage] = useState(1);

  // New filters start again from page 1.
  const filterKey = `${genreId}|${search}`;
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  if (filterKey !== lastFilterKey) {
    setLastFilterKey(filterKey);
    setPage(1);
  }

  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (genreId) params.set('genreId', genreId);
  if (search) params.set('search', search);
  const { data, error, loading } = useApi(`/books?${params}`);

  const books = toList(data);
  const meta = data?.meta;

  if (loading && !data) return <p className="state">Loading books...</p>;
  if (error)
    return <p className="state state--error">Could not load books. Is the API running?</p>;
  if (books.length === 0) return <p className="state">No books found.</p>;

  return (
    <>
      {meta && (
        <p className="result-count" aria-live="polite">
          {meta.total} {meta.total === 1 ? 'book' : 'books'}
        </p>
      )}
      <div className={`book-grid${loading ? ' is-loading' : ''}`}>
        {books.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
      {meta && meta.totalPages > 1 && (
        <nav className="pagination" aria-label="Pages">
          <button
            type="button"
            className="button-secondary"
            disabled={page <= 1 || loading}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span>
            Page {meta.page} of {meta.totalPages}
          </span>
          <button
            type="button"
            className="button-secondary"
            disabled={page >= meta.totalPages || loading}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </>
  );
}
