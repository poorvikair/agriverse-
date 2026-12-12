// Verification suite for AgriVerse Dirty Dozen security payloads.
export const dirtyDozenPayloads = [
  { name: 'Admin Self-Escalation', path: '/users/user1', payload: { uid: 'user1', role: 'admin', verified: false } },
  { name: 'Self-Verification Spoof', path: '/users/user1', payload: { verified: true } },
  { name: 'PII Cross-Read', path: '/users/user2', operation: 'get' },
  { name: 'PII List Scrape', path: '/users', operation: 'list' },
  { name: 'Shadow Ghost Field', path: '/fields/f1', payload: { isApproved: true } },
  { name: 'ID Poisoning', path: '/fields/' + 'a'.repeat(200), payload: { name: 'Bad' } },
  { name: 'Orphaned Booking', path: '/bookings/b1', payload: { fieldId: 'missing', equipmentId: 'missing' } },
  { name: 'Cross-Owner Equipment Edit', path: '/equipment/eq1', payload: { perAcreRate: 1 } },
  { name: 'Post-Approval Tampering', path: '/bookings/b_approved', payload: { completedAcres: 100 } },
  { name: 'Track Injection', path: '/bookings/b1/tracks/t1', payload: { lat: 12.9, lng: 77.5 } },
  { name: 'Invoice Amount Forgery', path: '/invoices/inv_settled', payload: { finalAmount: 0 } },
  { name: 'Timestamp Spoofing', path: '/fields/f2', payload: { createdAt: '2020-01-01T00:00:00Z' } },
];
