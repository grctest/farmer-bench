/** Per-database prepared-statement cache for hot persistence paths.
 *
 * Purpose: `bun:sqlite` re-plans on every `prepare`; phase commits insert
 * ledger/event/transcript/day-log rows repeatedly. Cache statements for the
 * lifetime of one `Database` handle and finalize them on store close.
 *
 * Durability is unchanged: statements run inside the same transactions as
 * before. A cache is scoped by the `Database` object, so two stores never share
 * statements.
 *
 * Owner: persistence/statement-cache.ts.
 */
import type { Database, Statement } from 'bun:sqlite';

/** Bounded map from SQL text to a reusable prepared statement. */
// @lat: [[persistence-formats#Persistence formats#Prepared statement cache]]
export class StatementCache {
  private readonly statements = new Map<string, Statement>();
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  /** Returns a cached statement, preparing it on first use. */
  get(sql: string): Statement {
    const cached = this.statements.get(sql);
    if (cached !== undefined) return cached;
    const statement = this.db.prepare(sql);
    this.statements.set(sql, statement);
    return statement;
  }

  /** Finalizes every cached statement exactly once. */
  close(): void {
    for (const statement of this.statements.values()) {
      try {
        statement.finalize();
      } catch {
        // A statement may already be finalized after a failed transaction;
        // closing the cache must still release the rest.
      }
    }
    this.statements.clear();
  }
}

const CACHES = new WeakMap<Database, StatementCache>();

/** Returns the cache bound to one open database. */
export function statementsFor(db: Database): StatementCache {
  let cache = CACHES.get(db);
  if (cache === undefined) {
    cache = new StatementCache(db);
    CACHES.set(db, cache);
  }
  return cache;
}

/** Finalizes and forgets the cache for one database before it closes. */
export function closeStatementCache(db: Database): void {
  const cache = CACHES.get(db);
  if (cache === undefined) return;
  cache.close();
  CACHES.delete(db);
}
