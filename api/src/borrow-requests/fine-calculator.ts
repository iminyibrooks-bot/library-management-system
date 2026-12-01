const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay: number,
): number {
  if (returnDate.getTime() <= dueDate.getTime()) return 0;

  const msLate = returnDate.getTime() - dueDate.getTime();
  const daysLate = Math.ceil(msLate / MS_PER_DAY);

  return Math.round(daysLate * ratePerDay * 100) / 100;
}
