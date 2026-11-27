# Stage 3 — Balance check

**Design claim.** `lat.md/invariants.md#Invariant hub`: the ledger balance invariant is checked on every validated tick and on every persisted read; `lat.md/finance.md#Ledger`: `assertLedgerBalanced` guards every state check.

**Source-verified implementation.** `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (`:223-253`) sums all account debits/credits, throws if global totals differ (`:224-236`), then iterates every posting and throws if an individual posting's entries don't balance (`:237-252`).

**Live callers (not test-only).**
- `src/farmbench/engine/state/invariants.ts:30` imports it and calls it at `:987` inside `assertStateInvariants` — the invariant hub.
- The hub is invoked on Night-close ticks via `facade.ts#endPhase:303-309` (validate at night or `validateAlways`) and on every persisted read via `snapshot-storage.ts#parseSnapshotRow:343-348`.
- `src/farmbench/runner/scripted.ts:1350` additionally calls it in the scripted driver.

**Test specification.** `tests/unit/engine/ledger.test.ts:17-82` (zeroed chart, balanced posting stream, rejection of unbalanced/unknown/repeated/non-positive entries); `tests/property/engine/ledger.test.ts:68-140` (every accepted posting stream balances/reconciles; close clears income/expense).

**What works.** Balance is a live invariant on both the mutation and read paths, not a test-only assertion. A shape-valid persisted state with broken ledger arithmetic fails read closed.

**What is broken/missing.** `endPhase` only validates at Night close by default (`:303-305`), so an unbalanced ledger introduced mid-day (if possible via a direct state mutation bypassing `postLedgerEntry`) would not be caught until the Night boundary — but every posting path goes through `postLedgerEntry`, so this is defense-in-depth rather than a live gap.

**Fix.** If stricter assurance is needed, set `validateAlways: true` for agentic runs (`facade.ts:193`), accepting the documented O(state) per-tick cost.

**Evidence class:** source-verified. No runtime probe run.
