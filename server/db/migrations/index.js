// Ordered list of migrations. Append new ones; never reorder or edit shipped ones.
import init from './0001_init.js';
import seed from './0002_seed.js';

export const MIGRATIONS = [
  { id: 1, name: 'init', sql: init },
  { id: 2, name: 'seed', sql: seed },
];
