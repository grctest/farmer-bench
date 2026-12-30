# 05 — Snapshot freeze

## Contract (docs)

- `lat.md/scoring.md#NAV and outcomes`: "Both bases are always carried
  (`openingBases`/`terminalBases`) so snapshots, drivers, and leaderboards
  cannot silently disagree on why a run failed."
- `lat.md/design-decisions.md`: `snapshot` caches by state identity;
  `navSnapshot` returns `navCents` and `navBasis` (`forced` when bankrupt,
  otherwise `holding`).
- `lat.md/architecture.md`: a bankrupt terminal state resolves to `bankrupt`
  even when the caller passes `completed`, and the breakdown carries
  `openingBases`/`terminalBases`.
- `lat.md/provenance-integrity.md`: persisted score parsing requires
  `profitCents` to reconcile opening and terminal NAV and fails closed on an
  unknown outcome string.

## Implementation trace

| Path | Symbol | Forced-NAV computation |
|---|---|---|
| Public snapshot | `src/farmbench/engine/facade.ts#computeNavSnapshot` (line 400) → `snapshot` (line 435) | `forcedLiquidationNav(state)` — no opening baseline, **no** NPC occupancy adjustment |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` (lines 1408-1470) | `forcedLiquidationBreakdown(terminal, pricers, opening)` + `npcCapacityNavAdjustmentCents` |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (line 6060) → `state/nav.ts#terminalNavCents` → `scoreFarmRun` | matches scoring |
| NAV tool | `src/farmbench/tools/registry/observability.ts#get_nav_breakdown` | `forcedLiquidationBreakdown(state)` + `withNpcCapacityAdjustmentForState` |
| `navFor` helper | `src/farmbench/engine/state/nav.ts#navFor` (line 35) | `forcedLiquidationBreakdown(state)` + `npcCapacityNavAdjustmentCents` |
| Persisted score | `src/farmbench/persistence/run-store.ts#scoreRunAtStop` (line 494) | `scoreFarmRun(openingState, terminalState, outcome)` |

`RunSnapshot` (`facade.ts`) carries `clock`, `stateHash`, `navCents`,
`navBasis`; it has no `outcome` or `reason` field. The persisted run score
(`run_score` row) carries the full `FarmScoreBreakdown` including `outcome`,
`openingBases` and `terminalBases`.

## Fixed-seed `seed: "1"` probe

| Surface | Value |
|---|---|
| `scoreFarmRun(opening, terminal, 'completed').outcome` | **`bankrupt`** (override respected) |
| `scoreFarmRun(...).terminal.total` | **17,398,468c** |
| `snapshot({ ...run, state: terminal }).navCents` | **17,385,550c** (mismatch, −12,918c) |
| `snapshot(...).navBasis` | `forced` |
| `buildObservation(terminal, {}).finance.navCents` | 17,398,468c (matches scoring) |
| `navFor(terminal, 'forced').cents` | 17,357,733c (mismatch, −40,735c) |
| `get_nav_breakdown` `forced.totalCents` | 17,357,733c (mismatch) |
| `get_insolvency_status.payoutCents` | 17,385,550c (matches snapshot, not scoring) |
| `npcCapacityNavAdjustmentCents(terminal, rawForced)` | −27,817c |
| `rawForcedNavCents = forcedLiquidationNav(terminal)` | 17,385,550c |

Persisted terminal score:

- `store.scoreRunAtStop('probe-run-1', 'completed')` persisted
  `outcome: 'bankrupt'` and `terminal.total: 17,398,468`.
- The score re-read from SQLite after reopen also reports
  `outcome: 'bankrupt'`, `terminal.total: 17,398,468`.

Test execution:

- `bun test tests/unit/scoring/nav-basis.test.ts` → 6 pass / **1 fail**:
  `snapshot reports forced NAV with a forced basis when bankrupt`, expected
  17398468, received 17385550.

## Assessment

- **Works:** the persisted terminal score is frozen, `outcome` is overridden to
  `bankrupt`, `navBasis` is `forced`, and the observation NAV matches scoring.
- **Broken:** the public `snapshot()` surface is not on the same forced-NAV
  authority as scoring (missing opening-state herd/environmental adjustment and
  the NPC occupancy adjustment). The committed `nav-basis` test is failing on
  current `HEAD`. `get_nav_breakdown.forced` is yet a third value. See F2 in
  [findings-and-fixes.md](findings-and-fixes.md).
- **Evidence class:** `docs-cited` + `source-verified` + `runtime-probed` +
  `test-verified`.

