const LABELS = {
  PENDING: 'Pending',
  APPROVED: 'On loan',
  REJECTED: 'Rejected',
  RETURNED: 'Returned',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
};

// A borrow request that is still out after its due date shows as Overdue.
export default function StatusBadge({ status, dueDate }) {
  const overdue =
    status === 'APPROVED' && dueDate && new Date(dueDate) < new Date();
  const tone = overdue ? 'overdue' : status.toLowerCase();
  return (
    <span className={`badge badge--${tone}`}>
      {overdue ? 'Overdue' : (LABELS[status] ?? status)}
    </span>
  );
}
