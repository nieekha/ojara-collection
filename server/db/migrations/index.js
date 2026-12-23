// Ordered list of migrations. Append new ones; never reorder or edit shipped ones.
import init from './0001_init.js';
import seed from './0002_seed.js';
import trackingCode from './0003_tracking_code.js';

export const MIGRATIONS = [
  { id: 1, name: 'init', sql: init },
  { id: 2, name: 'seed', sql: seed },
  { id: 3, name: 'tracking_code', sql: trackingCode },
];
