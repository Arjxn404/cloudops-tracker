// Shared test setup. Import this FIRST in a test file (before app.js)
// so NODE_ENV is "test" when the app is created (turns off request logging).
import { before, after, beforeEach } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';

let mongod;

// Starts a throwaway in-memory MongoDB for this test file and clears it between tests.
export function useTestDatabase() {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  });

  beforeEach(async () => {
    await mongoose.connection.db.dropDatabase();
  });

  after(async () => {
    await mongoose.disconnect();
    await mongod?.stop();
  });
}
