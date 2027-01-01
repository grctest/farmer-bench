# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/testing_prompts/13-invariant-violation-probe.md`.

Evidence: `runtime-probed` (fixed seed `1` for dispatcher probes) plus
`source-verified`. No `src/`, test, catalog, config or `lat.md/` file was
modified.

## Verdict

**Pass with findings.** Every normal expected rejection fires with a precise
message or tool code, and the dispatcher recovery path leaves the session
usable with an unchanged state hash after a rejection. The invariant gate has
two accepted corruptions that the prompt explicitly expects to reject, plus
three hardening gaps.

---

## F1 — HIGH: over-span owner hierarchy passes when worker seams are absent

**Where:** `src/farmbench/engine/delegation.ts#assertOrgHierarchy` (lines
149-230; specifically the `rawReports` loop at 170-194 and the node check at
215-217).

**Reproduced:** a `FarmState` with 11 employed field workers and no
`workerSeams` returns no error from `assertOrgHierarchy` **and** from
`assertStateInvariants`. With explicit `managerId: 'W-owner'` seams for all
11 workers, it correctly throws
`manager W-owner exceeds span of control (11 > 10)`.

**Root cause:**

- `rawReports` skips every seam whose `managerId` is `undefined` (line 172),
  so workers that default to the owner are never counted.
- The second loop compares `node.directReports.length` (the node's own
  reports) with `spanFor(state, node.managerId)` (its manager's span). For a
  leaf reporting to the owner, this is `0 > 10` and passes.

**Exact fix:** in `assertOrgHierarchy`:

```ts
// After the raw-seam validation loop, count effective reports for every
// employed non-owner worker using the same default-to-owner rule as managerFor.
const effectiveReports = new Map<string, string[]>();
for (const worker of state.labour?.workers ?? []) {
  if (!worker.employed || worker.id === ORG_OWNER_ID) continue;
  const managerId = managerFor(state, worker.id);
  effectiveReports.set(managerId, [
    ...(effectiveReports.get(managerId) ?? []),
    worker.id,
  ]);
}
for (const [managerId, reports] of effectiveReports) {
  const span = spanFor(state, managerId);
  if (reports.length > span) {
    throw new TypeError(
      `manager ${managerId} exceeds span of control (${reports.length} > ${span})`,
    );
  }
}
```

Remove or replace the incorrect node-side comparison at lines 215-217 with a
manager-side check (`directReports(state, node.managerId).length >
spanFor(state, node.managerId)`). Add a regression case to
`tests/unit/engine/org-hierarchy-raw-seam.test.ts` for 11 no-seam workers.

---

## F2 — HIGH: unbound herds are not checked against species housing caps

**Where:** `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`
(lines 534-563) and `src/farmbench/engine/housing.ts#assertHousingInvariants`
(lines 759-796).

**Reproduced:** the full hub accepts these unbound herds (no `housingId`):

- `layer` head 1501 (doc cap 1500)
- `dairy_cow` head 41 (cap 40)
- `beef_cow_calf` head 41 (cap 40)
- `swine` head 101 (cap 100)
- `guardian_dog` head 5 (cap 4)

`assertHousingInvariants` only checks assigned head against a bound
`housings` entry's `capacityHead`; `assertLivestock` does not check
`HERD_HOUSING_CAPS[herd.speciesId]`. `lat.md/livestock.md` says
`HERD_HOUSING_CAPS` bounds capacity and that a caller cannot raise the cap,
so the state invariant should reject an over-cap persisted herd.

**Exact fix:** add the species cap check in the herd loop of
`assertLivestock` (alongside the `healthPct` / `sowHead` checks):

```ts
const speciesCap =
  HERD_HOUSING_CAPS[herd.speciesId as keyof typeof HERD_HOUSING_CAPS];
if (speciesCap !== undefined && herd.head > speciesCap) {
  throw new TypeError(
    `herd ${herd.id} exceeds species housing cap (${herd.head} > ${speciesCap})`,
  );
}
```

Import `HERD_HOUSING_CAPS` from `../livestock-constants.ts` (currently only
`MAX_SOW_HEAD` and `WORKING_DOG_CAP` are imported).

---

## F3 — MEDIUM: `assertDomainCapabilities` cannot fail (tautological guard)

**Where:** `src/farmbench/engine/active-domains.ts#domainCapabilityMap`
(lines 49-107) and `#assertDomainCapabilities` (lines 155-163); also not
called from the dispatcher's post-handler validation
(`src/farmbench/runner/dispatcher.ts:1658-1680`).

**Reproduced:** for every capability row, `enabled` is derived from the same
state evidence used for `present` (`enabled` false/true always matches or is
weaker than `present`). No reachable state yields `enabled && !present`, so
the assertion is dead code. `lat.md/state-model.md` describes it as the
guard that stops a tool from operating on an unconfigured enterprise, but
the live gate is the dispatcher's `tool.prerequisite`/`hasDomain` check
(only 14 livestock tools carry a prerequisite).

**Exact fix:** give enablement an independent source (e.g. a persisted run
config enterprise-enable flag or seam marker) and keep `present` derived from
state evidence; then the `enabled && !present` branch becomes reachable.
Alternatively, remove `assertDomainCapabilities` and document the dispatcher
prerequisite as the single domain gate. If keep/repair, also call it in
`invokeToolCore` beside `assertStateInvariants(nextState)` so it runs on
commits, not just `facade.endPhase` at night/restore.

---

## F4 — MEDIUM: full hub is not run every tick; narrow summary tier misses work-order corruption

**Where:** `src/farmbench/engine/facade.ts#endPhase` (lines 333-339),
`src/farmbench/engine/tick.ts#runTick` (lines 105-123),
`src/farmbench/engine/state/invariants.ts#assertSummaryInvariants`
(lines 282-312).

**Reproduced:** with an invalid work-order operation, `runTick(...,
{validate:false})` returned the advanced tick with the invalid operation
intact; `endPhase` in the default facade path carried the corruption through
morning → afternoon → evening and only rejected it on the 4th transition
(`phaseBefore: "night"`). `assertSummaryInvariants` checks only schema
version, cash/ledger-cash equality and non-negative safe counters; it does
not call `assertLedgerBalanced` or work-order validation.

`lat.md/simulation.md` documents the night-close cadence explicitly, so this
is a documented policy rather than an accidental bug, but it contradicts the
probe prompt's "runs on every tick" requirement and means a day-phase
corruption can persist for a full day.

**Exact fix options:**

- If the prompt's every-tick contract is required: change `endPhase` to pass
  `validate: true` every tick (accepting the O(state) cost), or extend
  `assertSummaryInvariants` with the cheap subset needed (`assertLedgerBalanced`
  and work-order status/operation checks).
- Otherwise document the accepted night-close cadence in the probe's
  expectations and keep `validateAlways: true` for parity runs.

---

## F5 — MEDIUM: hub errors are not domain-tagged

**Where:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
(lines 256-258).

**Reproduced:** a state with both `schemaVersion = 2` and `clock.ticks = -1`
throws only `TypeError: state schemaVersion must be 1` from the hub, with no
domain prefix. `stateInvariantVerdicts` does return domain names, but the
hub's primary path — used by `runTick`, `endPhase`, snapshot reads and the
dispatcher's `INVARIANT_VIOLATION` envelope — exposes only a free-form
message. Some messages are domain-identifiable; generic ones are not.

**Exact fix:** wrap each entry in the hub so the domain travels with the
error, e.g.:

```ts
export function assertStateInvariants(state: FarmState): void {
  for (const entry of STATE_INVARIANT_DOMAINS) {
    try {
      entry.check(state);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new TypeError(`[${entry.domain}] ${message}`);
    }
  }
}
```

or introduce a `StateInvariantError` carrying `domain` and preserve it
through `stateInvariantVerdicts` and the dispatcher's rejection data.

---

## F6 — LOW: coverage `maskDetail` / `cellM` not validated by the invariant

**Where:**
`src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants`
(lines 1491-1562).

**Reproduced (source-verified + fixture):** `assertCoverageInvariants` checks
`doneAcres`, `progressPct`, `doneRuns` and `zoneProgress`, but never
validates `order.coverage.maskDetail` against its closed enum or
`order.coverage.cellM` against `{1, 5, 10}`. A forged state can claim
`maskDetail: "full"` while carrying legacy permille bands, or an unsupported
`cellM`, and still pass.

**Exact fix:** at the top of `assertCoverageInvariants`:

```ts
if (order.coverage.cellM !== 1 && order.coverage.cellM !== 5 && order.coverage.cellM !== 10) {
  throw new RangeError('coverage cellM must be 1, 5 or 10');
}
const maskDetail = order.coverage.maskDetail;
if (
  maskDetail !== undefined &&
  !['full', 'simplified', 'unavailable', 'unknown'].includes(maskDetail) &&
  maskDetail !== 'run-cap' &&
  maskDetail !== 'cell-cap' &&
  maskDetail !== 'unsupported-resolution'
) {
  throw new RangeError('coverage maskDetail is invalid');
}
```

Consider also consistency checks: `run-cap`/`cell-cap` should carry
permille-band runs (c1 <= 100).

---

## F7 — LOW: duplicate zero-value ledger account rows pass

**Where:** `src/farmbench/engine/ledger.ts#assertLedgerBalanced`
(lines 491-507).

**Reproduced:** duplicating an untouched account row (same `accountId`,
0 debits, 0 credits) passes `assertLedgerBalanced`. The live `postLedgerEntry`
path never generates duplicates, so this is a forged/migrated-state gap.

**Exact fix:** maintain a `seenAccounts` set in the account-reconciliation
loop and throw `TypeError('duplicate ledger account row: ...')` on a second
row with the same `accountId`; optionally assert the ids equal
`CHART_OF_ACCOUNTS` exactly.

---

## F8 — LOW / documentation: batch is independent, not transactional

**Where:** `src/farmbench/runner/dispatcher.ts#invokeBatch`
(lines 1849-1872) and comment lines 1859-1861.

**Reproduced:** `invokeBatch([get_observation, no_such_tool_xyz])` returns
`[OK, NOT_FOUND]`; the successful call is not rolled back. The existing test
`tests/unit/runner/invoke-batch-independence.test.ts` pins this. The probe
prompt refers to "transactional invoke/batch rollback", which the code does
not implement.

**Recommendation:** update the audit/prompt wording to "per-call atomic
state; batch calls apply independently" unless the product wants all-or-
nothing batch semantics, in which case restore `snapshotRun` on the first
rejection in `invokeBatch` (and update the independence test).

---

## Fix priority

| Order | Finding | Severity | Effort |
|---|---|---|---|
| 1 | F1 owner span implicit reports | High | Small |
| 2 | F2 unbound species housing cap | High | Small |
| 3 | F3 tautological domain guard | Medium | Medium |
| 4 | F4 every-tick validation cadence | Medium | Policy + small/medium |
| 5 | F5 domain-tagged hub errors | Medium | Small |
| 6 | F6 coverage maskDetail/cellM | Low | Small |
| 7 | F7 duplicate zero ledger rows | Low | Small |
| 8 | F8 batch wording / semantics | Low | Documentation |

## What passed

- Hub: 85/85 invariant domains pass on the starting state; single-failure
  ordering; per-domain verdicts; snapshot reads return
  `INVALID_PERSISTED_DATA`.
- Foundation: self-manager, unknown manager, non-foreman supervisor, cycles,
  foreman over-span, duplicate owner, invalid work-order operation, invalid
  machine configure/combine seams and unknown factory options were all
  rejected; tool-layer `MANAGER_NOT_FOREMAN`, `SPAN_EXCEEDED`,
  `HEADCOUNT_EXCEEDED` codes were observed.
- Scheduler: unsorted, overlapping, nested-overlap, run-cap, area-cap,
  malformed rectangle, progress mismatch and zone-progress bounds all
  rejected; cell-cap fallback logged with `maskDetail: "cell-cap"`.
- Ledger: all posting-shape, balance, once-key and overflow checks rejected;
  forged journal rows rejected; money/unit arithmetic rounded and rejected
  overflow correctly.
- Livestock/environment: housing capacity, unknown housing, reserves, health,
  sow cap, apiary state, manure mass conservation, waste spill clock and
  manure nutrient arithmetic all rejected.
- Recovery: rejected tools leave the state hash unchanged, receipts report
  before/after cash, and the session remains usable.


---

# Implementation status (2026-12-31)

All findings were addressed against the current tree. Note that the per-family
documents use a slightly different numbering for the two low-severity items
(`03-scheduler-coverage.md` calls the coverage gap F4 and
`04-ledger-money.md` calls the duplicate-account gap F5); they map to **F6** and
**F7** in this file's canonical numbering.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 over-span owner hierarchy | High | **Implemented and verified** | `src/farmbench/engine/delegation.ts#assertOrgHierarchy` (effective-report span pass; removed node-side mis-check) | `tests/unit/engine/org-hierarchy-raw-seam.test.ts` (new `implicit owner reports are span-checked without a seam`) — 4/4 pass |
| F2 unbound herd species housing cap | High | **Implemented and verified** | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` (+ `HERD_HOUSING_CAPS` import) | `tests/unit/engine/invariants-wave10-livestock.test.ts` (new `unbound herd species housing cap` cases) — 10/10 pass |
| F3 tautological domain guard | Medium | **Implemented and verified** | `src/farmbench/engine/active-domains.ts` (`assertDomainCapabilities` removed), `src/farmbench/engine/facade.ts` (4 call sites removed), `lat.md/state-model.md` (`Active domains`) | `tests/unit/engine/invariant-hardening.test.ts` (`domain prerequisite gate`) — 7/7 pass |
| F4 every-tick work-order validation | Medium | **Implemented and verified** | `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants` (work-order status/operation/progress checks) | `tests/unit/engine/invariant-hardening.test.ts`; `tests/unit/engine/every-tick-validation.test.ts` — 8/8 pass |
| F5 domain-tagged hub errors | Medium | **Implemented and verified** | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (`[domain]` prefix) | `tests/unit/engine/invariant-hardening.test.ts` (`invariant hub domain attribution`) |
| F6 coverage `cellM`/`maskDetail` validation | Low | **Implemented and verified** | `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` | `tests/unit/engine/work-orders-zones.test.ts` (new `coverage cellM and maskDetail must be published values`) — 23/23 pass |
| F7 duplicate zero-value ledger rows | Low | **Implemented and verified** | `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (`seenAccounts`) | `tests/unit/engine/invariant-hardening.test.ts` (`duplicate ledger account rows`) |
| F8 batch semantics | Low | **Already resolved in tree; verified** | No code change (`dispatcher.ts#invokeBatch` already transactional, `BATCH_ROLLED_BACK`) | `tests/unit/runner/invoke-batch-independence.test.ts` — 8/8 pass |

## Detail and intentional behavior changes

- **F1.** `assertOrgHierarchy` now counts effective reports for every employed
  non-owner worker through the same `managerFor` healing rule used by the org
  chart, and enforces `effectiveReports[manager] <= spanFor(manager)`. The
  incorrect node-side comparison (`node.directReports.length > spanFor(node.managerId)`)
  is removed. A forged 11-worker crew with no `workerSeams` now throws
  `manager W-owner exceeds span of control (11 > 10)` from both
  `assertOrgHierarchy` and the full hub.
- **F2.** `assertLivestock` rejects an unbound herd (neither `housingId` nor
  `facilityId`) whose `head` exceeds `HERD_HOUSING_CAPS[speciesId]`, matching
  the existing bound-housing capacity invariant. Herds bound to a housing row or
  a catalog facility keep their larger capacity authority. Behavior change:
  an unbound herd above its species cap is now invalid persisted state.
  Existing test fixtures that swapped a 60-head layer herd to `dairy_cow`
  without housing were corrected (`tests/unit/engine/advanced-reproduction.test.ts`
  now binds a `HSG-REPRO` freestall of 200 head).
- **F3.** Optional enterprises activate from state presence and no persisted
  enablement flag exists, so `capability.enabled && !capability.present` was
  unsatisfiable for every reachable `FarmState`. The dead assertion was
  removed and `lat.md/state-model.md` now names the dispatcher `tool.prerequisite`
  / `hasDomain` gate as the live domain gate. Behavior change: no runtime
  validation behavior is lost; the capability map stays an observational report.
- **F4.** `assertSummaryInvariants` (the cheap every-tick tier) now also checks
  work-order status, operation vocabulary and `progressPct` range. An invalid
  work-order operation is rejected on the first day-phase tick instead of
  surviving until night close; the `validate: false` benchmark path still skips
  the O(state) hub, as documented in `lat.md/simulation.md`.
- **F5.** Every hub failure message is prefixed with `[<domain>]`, preserving
  the original message text and the `RangeError` class where the inner check
  threw one.
- **F6.** `assertCoverageInvariants` validates `cellM` against `{1,5,10}` and
  `maskDetail` against the `CoverageMaskDetail` union.
- **F7.** `assertLedgerBalanced` rejects duplicate account rows by `accountId`.
- **F8.** Current-tree `invokeBatch` is transactional: the first rejected call
  restores the pre-batch snapshot and returns `BATCH_ROLLED_BACK` envelopes for
  the accepted calls. The audit's "independent batch" observation is stale; the
  current test pins rollback semantics.
