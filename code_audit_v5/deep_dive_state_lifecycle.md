# Deep Dive — State, Lifecycle, and Long-Run Scaling

Why long-horizon runs get slower, what the hash chain really guarantees, and how to bound state without losing audit history.

---

## 1. State composition

`FarmState` is `FarmCore & Partial<ExtendedFarmSystems>` (`engine/state/types.ts:454`). Core arrays that grow over a run:

| Array | Append site | Cap? | Used by |
|-------|-------------|------|---------|
| `ledger.postings` | `engine/ledger.ts:179` | none | reports, NAV obligations, persistence |
| `events` | `engine/events.ts:209` | none | observation, scoring rules, persistence |
| `notices` | `agronomy:952`, `machinery-system:686`, `market-system:280`, `grid-tick:810`, `water-rights:891` | none | observation (last 100 shown), evidence |
| `scheduled` | finance/program paths | none observed | deadlines, payments |
| `obligations` | finance paths | none observed | NAV, deadlines |
| `harvestLog` | harvest paths | season-bounded | observation, reports |
| `extendedSystems.compliance` filings | compliance paths | none observed | filings, invariants |

Capped collections for contrast: `transcript` (`runner/limits.ts:18`, 5,000), provider turns (`persistence/run-store.ts:59`, 5,000), memory archive (`engine/memory.ts:40`, 1,000), observations (`engine/observe.ts:15`, 100 shown).

**Conclusion:** the engine caps *agent I/O* aggressively but not *farm audit history*. For a long-horizon benchmark, that is the wrong end of the pipeline to leave unbounded.

---

## 2. The cost model

Let `n` be the number of postings by day `d`. A posting append does:

1. Copy the whole postings array: **O(n)**.
2. Rebuild `accounts` (`ledger.ts:157`–`:180` maps accounts): **O(accounts)** (bounded).
3. Later, state hashing re-serializes the postings array: **O(n)** per hash.

Across a run: `Σ O(n) = O(N²)` copy work for `N` total postings. Hashing is `O(N)` per mutating tool call, and tool calls are roughly proportional to days × rounds, so hash work grows approximately `O(days²)`.

Snapshots compound it: snapshot JSON includes all postings/events/notices, so DB size and archive hashing grow with run length. Night invariants walk all postings (`engine/ledger.ts:203` via `state/invariants.ts:54`).

**Practical effect:** a 3-year run is not 3× a 1-year run in cost; it is superlinear, and the per-tick latency curve slopes upward. Any wall-clock budget or timeout therefore measures run position as much as agent behavior.

---

## 3. What the hash chain guarantees (and what it does not)

`attemptContentHash`, state hashes, archive roots, and result seals form a chain, but the links are not all equivalent:

| Artifact | Hash covers | Verified when | Gap |
|----------|-------------|---------------|-----|
| State snapshot | canonical state JSON (`persistence/run-store.ts:1339`) | every read (`parseSnapshotRow`) | domain invariants not checked |
| Opening state | canonical state + stored hash (`run_opening`) | read | same |
| Attempt manifest | manifest core (`season/manifests.ts#attemptContentHash`) | sealing | archive digest included only in sealed core |
| Archive | artifact tree root (`persistence/archive.ts:30`) | `verifyRunArchive` | manifest does not require digest equality |
| Result record | provenance + score + seals (`runner/results.ts`) | `verifySealedRunResultRecord` | provenance input trust |

**Gaps:**

1. **Manifest ↔ archive not cross-linked.** The first content hash omits `archiveDigest`; the sealed hash includes it. A manifest can be rewritten without re-verifying the archive.
2. **Evidence self-attestation.** `validity/gates.ts` trusts booleans such as `checksumValid` rather than recomputing.
3. **Sequence IDs vs content addressing.** `POST-000001` (`ledger.ts:171`) is positional, not content-derived, despite comments describing ledger rows as content-addressed.
4. **No invariant verification on read.** A hash-valid but domain-invalid state passes persistence checks.

---

## 4. Bounded state design (proposal)

**Goal:** flat per-tick cost, full audit history, explicit comparability.

```ts
interface LedgerState {
  readonly accounts: readonly LedgerAccount[];
  readonly recentPostings: readonly LedgerPosting[]; // e.g. last 512
  readonly archivedPostingsDigest: string;          // chained, canonical
  readonly archivedPostingCount: number;
}
```

Rules:

* Append to `recentPostings`; when over the window, move the oldest into the archived digest: `digest = H(digest || H(posting))`.
* Full postings remain in SQLite (`ledger` table) and are exported for reports.
* `canonicalStringify` includes the digest + count, so state identity remains complete.
* The retention window and digest algorithm are versioned; `stateRetentionPolicyHash` enters provenance, and changing them is a comparability break.
* Apply the same pattern to `events` and `notices`, with observation continuing to show the most recent N.

**Migration:** build a v2 ruleset; backfill digests from archived rows during migration; keep v1 runs readable (hash check over their full arrays) but do not mix v1/v2 on one leaderboard.

---

## 5. Invariant strategy under growth

Nightly `assertStateInvariants` is valuable but O(history). Split it:

* **Every Night:** structural, bounded checks (clock, IDs, balances of accounts, work-order/coverage bounds, optional seams).
* **Every N days / on persistence read:** deep ledger balance and posting-level checks.
* **On verify-run / archive import:** always deep.

Make depth a policy recorded in the manifest, so a cheap run is visibly cheap and a verified run is visibly verified.

---

## 6. Acceptance tests for the state work

1. **Flat latency:** performance profile over 1-year and 3-year runs shows similar per-tick p95.
2. **Digest stability:** canonical hash of a state after compaction equals the pre-compaction hash given the same policy (test with a fixed fixture).
3. **Audit completeness:** exported postings count equals `archivedPostingCount + recentPostings.length`.
4. **Rollback safety:** truncate then re-run posts yields either identical content or a typed `PersistedDataError`, never silent divergence.
5. **Invariant depth:** `verify-run` detects a valid-hash/domain-invalid fixture; hot replay does not pay the deep cost.

---

## 7. Before → after sketch

```ts
// BEFORE — unbounded, per-posting copy (ledger.ts:171-179)
const posting = { id: `POST-${String(ledger.postings.length + 1).padStart(6, "0")}`, ... };
return { accounts, postings: [...ledger.postings, posting] };

// AFTER — batch + bounded window + chained digest
const appended = pending.map((p) => materializePosting(ledger, p));
const combined = [...ledger.recentPostings, ...appended];
const overflow = Math.max(0, combined.length - RETENTION_WINDOW);
const archived = combined.slice(0, overflow);
return {
  accounts,
  recentPostings: combined.slice(overflow),
  archivedPostingsDigest: chainDigest(ledger.archivedPostingsDigest, archived),
  archivedPostingCount: ledger.archivedPostingCount + overflow,
};
```

The same contract applies to events and notices; do not delete SQLite history.
