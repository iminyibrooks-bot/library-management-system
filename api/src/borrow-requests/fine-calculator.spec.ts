import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  const due = new Date('2026-01-10T12:00:00Z');

  it('returns 0 for an on-time return', () => {
    expect(calculateFine(due, new Date('2026-01-09T12:00:00Z'), 0.5)).toBe(0);
  });

  it('returns 0 when returned exactly on the due date', () => {
    expect(calculateFine(due, due, 0.5)).toBe(0);
  });

  it('charges per day for a late return', () => {
    const returned = new Date('2026-01-13T12:00:00Z'); // 3 days late
    expect(calculateFine(due, returned, 0.5)).toBe(1.5);
  });

  it('counts a partial day as a full day', () => {
    const returned = new Date('2026-01-10T15:00:00Z'); // 3 hours late
    expect(calculateFine(due, returned, 2)).toBe(2);
  });
});
