// Shows a rating as five stars, e.g. 3.6 shows four filled stars.
export default function StarRating({ value, size = 'md' }) {
  const filled = Math.round(value);
  return (
    <span
      className={`stars stars--${size}`}
      role="img"
      aria-label={`${value.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= filled ? 'star star--on' : 'star'} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  );
}
