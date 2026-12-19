'use strict';
const sqlite = require('node:sqlite');
const Database = sqlite.Database ?? sqlite.DatabaseSync;
function openDb(filename) {
  const db = new Database(filename);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  return db;
}
module.exports = {openDb};
