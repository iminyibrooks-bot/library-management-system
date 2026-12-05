import { Link, useParams } from 'react-router-dom';
import { toList } from '../api.js';
import { useApi } from '../useApi.js';
import { useReadingList } from '../context/ReadingListContext.jsx';
import Reviews from '../components/Reviews.jsx';

export default function BookDetail() {
  const { id } = useParams();
  const { data: book, error, errorStatus, loading } = useApi(`/books/${id}`);
  // GET /books/:id returns genreId only, so the name comes from the genre list.
  const genres = useApi('/genres');
  const { list, addBook, removeBook } = useReadingList();

  const ready = !loading && !error && book;
  const inList = ready ? list.some((b) => b.id === book.id) : false;
  const genreName = ready
    ? (book.genre?.name ?? toList(genres.data).find((g) => g.id === book.genreId)?.name)
    : undefined;

  return (
    <main className="page">
      <Link to="/" className="back-link">
        &larr; Back to catalog
      </Link>
      {loading && <p className="state">Loading book...</p>}
      {errorStatus === 404 && <p className="state">Book not found.</p>}
      {error && errorStatus !== 404 && (
        <p className="state state--error">Could not load this book.</p>
      )}
      {ready && (
        <article className="detail card">
          {genreName && <p className="eyebrow">{genreName}</p>}
          <h1>{book.title}</h1>
          <p className="detail__author">by {book.author}</p>
          <dl className="facts">
            <dt>ISBN</dt>
            <dd>{book.isbn}</dd>
            <dt>Copies</dt>
            <dd>{book.totalCopies}</dd>
          </dl>
          {inList ? (
            <button type="button" className="button-secondary" onClick={() => removeBook(book.id)}>
              Remove from reading list
            </button>
          ) : (
            <button
              type="button"
              className="button-primary"
              onClick={() => addBook({ id: book.id, title: book.title, author: book.author })}
            >
              Add to reading list
            </button>
          )}
        </article>
      )}
      {ready && <Reviews bookId={book.id} />}
    </main>
  );
}
