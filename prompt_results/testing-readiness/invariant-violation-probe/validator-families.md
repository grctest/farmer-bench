# Validator families

Docs: `lat.md/invariants.md`; `lat.md/simulation.md#Farm state and invariants`; `lat.md/scheduler.md#Coverage encoding and zone commits`; `lat.md/finance.md#Ledger`.
Source: `src/farmbench/engine/state/invariants.ts` and delegates, `delegation.ts#assertOrgHierarchy`, `scheduler/work-orders.ts#assertCoverageInvariants`, `ledger.ts#assertLedgerBalanced`, `active-domains.ts#assertDomainCapabilities`.

## Attempts and observed gates (source-verified)

### Hub gate

`assertStateInvariants` (invariants.ts:115+) first requires `schemaVersion === 1`, then runs cross-cutting checks (clock, unique ids, machine install seam, non-negative quantities, memory, finance, insurance) and delegates in a fixed order to ~40 domain validators, ending with ledger, compliance, waste, scheduled items, aid filings, work orders and coverage. Every check is structural: it validates shape, bounds, uniqueness, date ordering and cross-field arithmetic but never repairs state. A corrupt state throws at the phase boundary with a subsystem-specific message.

Entry points: `src/farmbench/engine/facade.ts` (`endPhase` at Night close or `validateAlways`, snapshot reads), `src/farmbench/runner/dispatcher.ts` (after every mutation), and `src/farmbench/persistence/persisted-json.ts` on snapshot reads.

### Foundation / org hierarchy - guarded

`assertOrgHierarchy` (delegation.ts:145+):

- rejects a duplicate owner worker id;
- rejects a worker managing itself (cycle of length 1);
- rejects an unknown manager (`!known.has(managerId)`);
- rejects an employed manager who cannot supervise (non-foreman);
- then bounds spans: `OWNER_SPAN_OF_CONTROL = 10`, `FOREMAN_SPAN_OF_CONTROL = 5`.

A manager who left (listed, not employed) stays healable by design; a dangling/self/illicit manager is rejected before `managerFor` heals it.

### Scheduler coverage - guarded

`assertCoverageInvariants` (work-orders.ts:1449) is called from the hub for every order carrying coverage; it requires sorted, non-overlapping runs (same-row and cross-row), and rejects malformed legacy permille bands and true cell-mask runs alike. Mask creation falls back to permille bands above `WORK_ORDER_MASK_RUN_CAP = 512` (with a stable fallback note) and to the permille fast path above `WORK_ORDER_MASK_CELL_CAP = 100_000`, so the cap is a bounded-risk control rather than silent corruption.

### Ledger - guarded

`assertLedgerBalanced` (ledger.ts:438) sums account debits and credits and throws when they differ, re-validates every posting's entries (`validatePostingEntries`), checks once-key uniqueness, and reconciles the journal against account balances. A posting that does not balance is rejected outright by `postLedgerEntry`, so a subsystem cannot mint or lose cents.

### Livestock / environment - guarded

`assertLivestock` bounds `healthPct` 0..100, `sowHead` by `MAX_SOW_HEAD`, apiary mite/placement factors and requeen pairing; `assertApiaryContracts` re-derives settlement cents and rejects overlapping accepted contracts. Manure records are checked for nutrient accounting and 5-year plan retention; waste rejects future/out-of-order collection days and spill clock mismatches; sprayer hygiene bounds collections, unique ids, known residue modes and in-year expiries.

### Domains - guarded

`assertDomainCapabilities` (active-domains.ts:155-163) throws when a domain claims `enabled` without `present` state. It is called by `createRun`, `restoreRun`, `endPhase` and the snapshot path (facade.ts:220, 280, 334, 384).

## Verdict

**Guarded** across all six families.
