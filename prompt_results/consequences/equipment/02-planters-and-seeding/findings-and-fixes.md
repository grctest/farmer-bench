# Findings and fixes

## Resolved since prior audit

No prior audit used as proof. No current gap re-asserted from old text.

## [INVALIDATED] FB-EQ02-01 — Seed contamination consequence is advertised but not implemented

**Invalidated:** both cited symbols now exist and the contamination share is consumed at planting
settlement: `seedLotContaminationShare` and `seedLotExitGate` live at
`crop-completion.ts:281-338`, `seedLotEstablishmentFactor` folds the share in at
`crop-completion.ts:256`, and the factor has live callers at `crop-completion.ts:852` and
`crop-zone-commit.ts:267` (source-verified). The residual gap (no producer stamps the stamp) is
carried as NEW-01 below.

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
- **Re-verified:** the full-heal call is still `machinery-system.ts:2684` inside
  `runScheduledMaintenance` (defined at `:2614`), debited at `:2657` with
  `machineMaintenanceCostCents` (`machinery.ts:267-273`) (source-verified). Same
  root cause as FB-EQ01-01 in the tractor report; that ID is the canonical one.

## FB-EQ02-03 — Planter calibration debits appear in `regimeFuelUplift` before any `calibrationDays` record; the notice path differs from till/tyre

- **Severity:** Low (observability)
- **Evidence:** source-verified
- **Location:** `machinery-system.ts:1264-1277` (planter notice is emitted even with an undefined stamp because the guard exempts `plant`).
- **Why it matters:** this is actually the *correct* behaviour for planters and contrasts with the till/tyre gap in audit 01 (FB-EQ01-02). Recorded for cross-reference; the planter path is consistent.
- **Exact fix:** none for planters; align the till/tyre path to this one.
- **Re-verified:** the guard at `machinery-system.ts:1194-1205` exempts `plant`
  (alongside `bale_forage`/`bale_straw`), and the planter notice fires at
  `:1264-1277` (source-verified).

## New findings (enhancement pass)

## NEW-01 — Seed-contamination stamp has a reader but no producer; exit gate has no outlet caller

- **Severity:** Medium (partial mechanic / hidden state)
- **Evidence:** source-verified absence (grep)
- **Location:** `[[src/farmbench/engine/state/foundation-seams.ts#SeedLotState]]`
  (`foundation-seams.ts:185-209`) declares `SeedLotState.contamination`; readers are
  `[[src/farmbench/engine/crop-completion.ts#seedLotEstablishmentFactor]]`
  (`crop-completion.ts:256`) and `[[src/farmbench/engine/crop-completion.ts#seedLotExitGate]]`
  (`:281-338`). `[[src/farmbench/engine/input-market.ts#mintOrderedSeedLot]]`
  (`input-market.ts:538-590`) creates every ordered seed lot without the stamp, and
  `rg 'seedLot[^\n]*contamination|contamination[^\n]*seedLot' src` returns only those
  three reader lines; `SeedLotContaminationState` is referenced nowhere outside
  `foundation-seams.ts`.
- **Why it matters:** the establishment debit and the exit gate can never fire because no
  game path ever marks a seed lot contaminated (flood, refused lot, dirty tender, chemical
  carryover). The advertised contamination consequence is still dead end-to-end, just at the
  producer instead of the consumer; `seedLotExitGate` also has no outlet caller (grep shows
  only its definition at `crop-completion.ts:305`).
- **Exact fix:** stamp `contamination` where a tainted source is known - at seed intake from a
  contaminated/refused grain lot or flood/chemical event, and at tender cleanout failure - and
  call `seedLotExitGate` from every seed-lot exit (sale, donation, feed diversion, insurance,
  salvage, collateral). Or delete the state field and the docs claiming it.
- **Positive regression:** a seed lot stamped `{kind:'flood', sharePct:0.6}` plants with a
  0.4 establishment factor and is refused or max-docked at each exit; a paid remediation
  clears it.
- **Negative regression:** a clean lot plants at factor 1 and exits at `SEED_CLEAN`; a
  caller-supplied `contaminationPct:0` cannot clear a persisted stamp.

## Unverified

- Thin/failed/contaminated crop-lot refusal at every outlet: unverified.
- Duplicate plant completion seed double-consumption: unverified.
- Runtime seed effects at seeds 1/2/3: not re-probed.

## Enhancement pass summary

| Finding | Disposition | Current evidence |
|---|---|---|
| FB-EQ02-01 | Invalidated | readers now at `crop-completion.ts:256`, `:281-338`; callers `:852`, `crop-zone-commit.ts:267` |
| FB-EQ02-02 | Confirmed (canonical FB-EQ01-01) | `machinery-system.ts:2614`, `:2657`, `:2684` |
| FB-EQ02-03 | Confirmed | `machinery-system.ts:1194-1205`, `:1264-1277` |
| NEW-01 | New (Medium) | no writer of `SeedLotState.contamination`; `seedLotExitGate` uncalled |

Counts: 2 confirmed / 0 corrected / 1 invalidated / 1 new. Runtime was not re-probed.
