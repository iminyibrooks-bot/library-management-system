import { useState } from 'react';
import AdminNav from '../../components/AdminNav.jsx';
import { apiFetch, toList } from '../../api.js';
import { useApi } from '../../useApi.js';

const EMPTY = { title: '', author: '', isbn: '', totalCopies: 1, genreId: '' };

export default function AdminBooks() {
  const books = useApi('/books?limit=100');
  const genres = useApi('/genres');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState(null); // { type, text }
  const [saving, setSaving] = useState(false);

  const list = toList(books.data);
  const genreList = toList(genres.data);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  function startEdit(book) {
    setEditingId(book.id);
    setMessage(null);
    setForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      totalCopies: book.totalCopies,
      genreId: String(book.genreId),
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const body = {
      title: form.title.trim(),
      author: form.author.trim(),
      isbn: form.isbn.trim(),
      totalCopies: Number(form.totalCopies),
      genreId: Number(form.genreId),
    };
    try {
      if (editingId) {
        await apiFetch(`/books/${editingId}`, { method: 'PATCH', body });
        setMessage({ type: 'success', text: `Saved "${body.title}".` });
      } else {
        await apiFetch('/books', { method: 'POST', body });
        setMessage({ type: 'success', text: `Added "${body.title}".` });
      }
      cancelEdit();
      books.reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(book) {
    if (!window.confirm(`Delete "${book.title}"? Its borrow requests and reviews are deleted too.`)) {
      return;
    }
    try {
      await apiFetch(`/books/${book.id}`, { method: 'DELETE' });
      if (editingId === book.id) cancelEdit();
      setMessage({ type: 'success', text: `Deleted "${book.title}".` });
      books.reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  const genreName = (id) => genreList.find((g) => g.id === id)?.name ?? '–';

  return (
    <main className="page page--wide">
      <AdminNav />
      <div className="page-header">
        <h1>Books</h1>
      </div>

      <div className="admin-layout">
        <form className="card form" onSubmit={handleSubmit}>
          <h2>{editingId ? 'Edit book' : 'Add a book'}</h2>
          <label className="field">
            Title
            <input value={form.title} onChange={update('title')} required />
          </label>
          <label className="field">
            Author
            <input value={form.author} onChange={update('author')} required />
          </label>
          <label className="field">
            ISBN
            <input value={form.isbn} onChange={update('isbn')} required />
          </label>
          <div className="field-row">
            <label className="field">
              Copies
              <input
                type="number"
                min="1"
                value={form.totalCopies}
                onChange={update('totalCopies')}
                required
              />
            </label>
            <label className="field">
              Genre
              <select value={form.genreId} onChange={update('genreId')} required>
                <option value="" disabled>
                  Choose a genre
                </option>
                {genreList.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {message && (
            <p className={`state state--${message.type}`} role="status">
              {message.text}
            </p>
          )}
          <div className="button-row">
            <button type="submit" className="button-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add book'}
            </button>
            {editingId && (
              <button type="button" className="button-secondary" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <div>
          {books.error && <p className="state state--error">{books.error}</p>}
          {books.loading && !books.data && <p className="state">Loading books...</p>}
          {list.length > 0 && (
            <div className={`table-wrap${books.loading ? ' is-loading' : ''}`}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Genre</th>
                    <th className="numeric">Copies</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {list.map((book) => (
                    <tr key={book.id} className={editingId === book.id ? 'is-selected' : ''}>
                      <td>
                        {book.title}
                        <span className="cell-note">
                          {book.author} · ISBN {book.isbn}
                        </span>
                      </td>
                      <td>{book.genre?.name ?? genreName(book.genreId)}</td>
                      <td className="numeric">{book.totalCopies}</td>
                      <td className="actions">
                        <button
                          type="button"
                          className="button-secondary"
                          onClick={() => startEdit(book)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="button-danger"
                          onClick={() => handleDelete(book)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
