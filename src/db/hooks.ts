import { useSyncExternalStore } from 'react';
import { database } from './database';
import type { DbFile } from '../models/types';

/** Subscribes a component to the local database; re-renders on every write. */
export function useDb(): DbFile {
  return useSyncExternalStore(database.subscribe, database.getSnapshot);
}
