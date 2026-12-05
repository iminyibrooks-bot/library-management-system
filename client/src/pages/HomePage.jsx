import { useEffect, useState } from 'react';
import BookGrid from '../components/BookGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';
import { API_URL, toList } from '../api.js';

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [genreId, setGenreId] = useState('');
  const [genres, setGenres] = useState([]);

  useEffect(() => {
    fetch(`${API_URL}/genres`)
      .then((res) => res.json())
      .then((json) => setGenres(toList(json)))
      .catch(() => setGenres([]));
  }, []);

  return (
    <main className="page">
      <h1>Library Catalog</h1>
      <p className="page-intro">
        Search by title or author, or filter by genre. Open a book to add it to
        your reading list or read its reviews.
      </p>
      <div className="filters">
        <SearchBar onSearch={setSearch} />
        <select
          value={genreId}
          onChange={(e) => setGenreId(e.target.value)}
          aria-label="Filter by genre"
        >
          <option value="">All genres</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>
      <BookGrid genreId={genreId} search={search} />
    </main>
  );
}
