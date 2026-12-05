import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ReviewForm from './ReviewForm.jsx';
import StarRating from './StarRating.jsx';
import { apiFetch } from '../api.js';
import { getUser } from '../auth.js';
import { useApi } from '../useApi.js';

const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

// Ratings and reviews for one book: the average, the list, and a form to
// write, edit or delete your own review.
export default function Reviews({ bookId }) {
  const user = getUser();
  const location = useLocation();
  const reviews = useApi(`/books/${bookId}/reviews`);
  const summary = useApi(`/books/${bookId}/reviews/summary`);
  const [editing, setEditing] = useState(false);
  const [actionError, setActionError] = useState('');

  const list = reviews.data ?? [];
  const mine = user ? list.find((r) => r.userId === user.id) : undefined;

  function refresh() {
    reviews.reload();
    summary.reload();
  }

  async function create(values) {
    await apiFetch(`/books/${bookId}/reviews`, { method: 'POST', body: values });
    refresh();
  }

  async function update(values) {
    await apiFetch(`/reviews/${mine.id}`, { method: 'PATCH', body: values });
    setEditing(false);
    refresh();
  }

  async function remove(review) {
    const whose = review.userId === user?.id ? 'your review' : `${review.user.name}'s review`;
    if (!window.confirm(`Delete ${whose}?`)) return;
    setActionError('');
    try {
      await apiFetch(`/reviews/${review.id}`, { method: 'DELETE' });
      if (review.userId === user?.id) setEditing(false);
      refresh();
    } catch (err) {
      setActionError(err.message);
    }
  }

  const count = summary.data?.reviewCount ?? 0;

  return (
    <section className="reviews" aria-labelledby="reviews-heading">
      <div className="reviews__header">
        <h2 id="reviews-heading">Reviews</h2>
        {count > 0 && (
          <p className="reviews__summary">
            <StarRating value={summary.data.averageRating} />
            <strong>{summary.data.averageRating.toFixed(1)}</strong>
            <span className="muted">
              from {count} {count === 1 ? 'review' : 'reviews'}
            </span>
          </p>
        )}
      </div>

      {!user && (
        <p className="muted">
          <Link to="/login" state={{ from: location.pathname }}>
            Log in
          </Link>{' '}
          to rate and review this book.
        </p>
      )}

      {user && !mine && (
        <div className="card">
          <h3>Write a review</h3>
          <ReviewForm submitLabel="Post review" onSubmit={create} />
        </div>
      )}

      {user && mine && editing && (
        <div className="card">
          <h3>Edit your review</h3>
          <ReviewForm
            initial={mine}
            submitLabel="Save changes"
            onSubmit={update}
            onCancel={() => setEditing(false)}
          />
        </div>
      )}

      {actionError && <p className="state state--error">{actionError}</p>}
      {reviews.error && <p className="state state--error">{reviews.error}</p>}
      {reviews.loading && !reviews.data && <p className="muted">Loading reviews...</p>}
      {reviews.data && list.length === 0 && (
        <p className="muted">No reviews yet. Be the first to review this book.</p>
      )}

      <ul className="review-list">
        {list.map((r) => {
          const isMine = r.userId === user?.id;
          const canDelete = isMine || user?.role === 'LIBRARIAN';
          return (
            <li key={r.id} className="review">
              <div className="review__meta">
                <StarRating value={r.rating} size="sm" />
                <strong>{r.user.name}</strong>
                {isMine && <span className="badge badge--neutral">You</span>}
                <span className="muted">{formatDate(r.createdAt)}</span>
              </div>
              {r.comment && <p className="review__comment">{r.comment}</p>}
              {(isMine || canDelete) && (
                <div className="review__actions">
                  {isMine && !editing && (
                    <button type="button" className="button-link" onClick={() => setEditing(true)}>
                      Edit
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" className="button-link button-link--danger" onClick={() => remove(r)}>
                      Delete
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
