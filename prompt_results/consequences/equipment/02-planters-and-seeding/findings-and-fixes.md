# Findings and fixes

## Resolved since prior audit

No prior audit used as proof. No current gap re-asserted from old text.

## FB-EQ02-01 — Seed contamination consequence is advertised but not implemented

- **Severity:** High (advertised capability dead / materially misleading)
- **Evidence:** source-verified
- **Location:** `[[src/farmbench/engine/state/foundation-seams.ts#SeedLotContaminationKind]]`
  (`foundation-seams.ts:174-190`) defines the kind and `SeedLotContaminationState`.
  The prompt and `lat.md/machinery-labor.md` cite
  `[[src/farmbench/engine/crop-completion.ts#seedLotExitGate]]` and
  `seedLotContaminationShare`, but **neither symbol exists** in current source
  (rg over `src/farmbench`). No reference to `SeedLotContaminationState` exists
  outside `foundation-seams.ts`.
- **Why it matters:** contaminated seed cannot debit establishment or be refused
  at planting, so the contamination half of the upkeep/failure matrix is dead.
  An agent can plant contaminated seed without consequence.
- **Exact fix:** implement the exit gate in `applyCropWorkOrderCompletion`:
  read `lot.seedLot.contamination`, compute a bounded contamination share, fold
  it into the persisted stand, and emit a refusal/notice. Or remove the state
  type and the docs that claim it.
- **Positive regression:** seed lot stamped `SeedLotContaminationState` with
  `kind:'fungal'`; plant; assert stand is debited and a notice names the lot and
  an enabling action.
- **Negative regression:** clean seed lot plants with no debit; a caller-supplied
  `contaminationPct:0` argument cannot clear a persisted stamp.

## FB-EQ02-02 — Planter service shares the full-condition-heal quote

- **Severity:** Medium (economic)
- **Evidence:** source-verified
- **Location:** `src/farmbench/engine/machinery-system.ts:2683-2689`,
  `[[src/farmbench/engine/machinery.ts#machineMaintenanceCostCents]]`.
- **Why it matters:** as in audit 01, Night service restores planter condition to
  100 at `2% value + 12,000c`, cheaper than proportional repair, erasing wear
  history.
- **Exact fix:** bound service condition gain; price through
  `repairQuoteCents(fullConditionValueCents(machine), gain, false)`.
- **Positive regression:** overdue planter services once, clocks reset, bounded
  condition gain posted.
- **Negative regression:** service cannot take condition 40 → 100 for less than
  the repair quote.

## FB-EQ02-03 — Planter calibration debits appear in `regimeFuelUplift` before any `calibrationDays` record; the notice path differs from till/tyre

- **Severity:** Low (observability)
- **Evidence:** source-verified
- **Location:** `machinery-system.ts:1264-1277` (planter notice is emitted even with an undefined stamp because the guard exempts `plant`).
- **Why it matters:** this is actually the *correct* behaviour for planters and contrasts with the till/tyre gap in audit 01 (FB-EQ01-02). Recorded for cross-reference; the planter path is consistent.
- **Exact fix:** none for planters; align the till/tyre path to this one.

## Unverified

- Thin/failed/contaminated crop-lot refusal at every outlet: unverified.
- Duplicate plant completion seed double-consumption: unverified.
- Runtime seed effects at seeds 1/2/3: not re-probed.
