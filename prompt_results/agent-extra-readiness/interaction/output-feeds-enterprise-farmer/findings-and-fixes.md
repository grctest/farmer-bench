# Findings and fixes

Audit date: 2026-12-29. Lens: mint-once / consume-once / settled output across
value-added processing, specialty post-harvest, diversified enterprises and inventory
consumption. Evidence classes: `source-verified`, `caller-verified`,
`runtime-probed` (`--seed 1`).

## F1 [HIGH] Normal engine refusals surface as `HARNESS_ERROR` because their codes are unregistered

**Observed**

- `process_harvest_lot` on an already graded lot returns
  `HARNESS_ERROR: tool process_harvest_lot returned unregistered result code ALREADY_GRADED`
  (probe 03).
- `process_harvest_lot` on a bad-unit lot returns `HARNESS_ERROR` for `INVALID_UNIT`
  (probe 06).
- `process_value_added_batch` on a zero-value lot returns `HARNESS_ERROR` for
  `NO_PROVENANCE` (probe 06).
- A graded contract-gated crop (potato) sold at `sell_direct` / `sell_spot` returns
  `HARNESS_ERROR` for `NO_CONTRACT` (probes 06, 07).

**Cause**

- Engine returns the codes: `src/farmbench/engine/postharvest.ts:560` (`ALREADY_GRADED`),
  `src/farmbench/engine/postharvest.ts:581,603,629` (`INVALID_UNIT`),
  `src/farmbench/engine/value-added-processing.ts:1124` (`NO_PROVENANCE`),
  `src/farmbench/engine/market-sale-paths.ts:31` (`NO_CONTRACT`).
- `src/farmbench/tools/tool-codes.ts` does not list any of them (`isKnownToolCode`
  returns false in probe 06).
- `src/farmbench/runner/dispatcher.ts` (~line 1615) converts any unregistered result code
  into `HARNESS_ERROR` and calls `pushHarnessError`, polluting the attempt's harness-fault
  record.

**Fix**

1. Add the four codes to the registered code tables in
   `src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODES` / `HandlerToolResultCode`,
   with `NO_CONTRACT` in the sales refusal family and `ALREADY_GRADED`/`INVALID_UNIT`/
   `NO_PROVENANCE` in the domain refusal family). They already exist in the web language
   map (`src/_astro/src/game/language.ts`), so the vocabulary was intended.
2. Add a regression test asserting every code returned by
   `processHarvestLot`, `processValueAddedBatch` and the sale paths is
   `isKnownToolCode`.
3. Keep the refusal behaviour unchanged — the invariants already hold; only the
   classification is wrong.

## F2 [HIGH] Source-herd provenance is lost once the source lot is consumed; gates and observation lose the herd

**Observed (probe 06)**

- Raw milk lot `L-RAW-MILK` had `sourceHerdId: 'H-001'`. After
  `process_value_added_batch` consumed it into cheese:
  - output lot `VAL-LOT-VAL-cheese-0-1-1-0-1-1` has `processedFromLotId` but no
    `sourceHerdId`;
  - `lotSourceHerdIds(output, state.inventory)` returns `[]`;
  - `get_observation.lineage` has the source/output ids but no `sourceHerdIds`;
  - `finishedGoodSaleGate(...)` and `gradedLotSaleGate(...)` both return `null`.

**Cause**

- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` builds the
  output lot without `sourceHerdId` (the batch captures only
  `sourceWithdrawalUntilTick` at processing time).
- `src/farmbench/engine/postharvest.ts#processHarvestLot` copies `seedLotId` and
  `sourceLotId` but not `sourceHerdId`/`origin`.
- `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` looks up only
  `state.inventory.find(id === batch.sourceLotId)`; once the source is gone it passes
  `sourceHerdIds = []`.
- `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate` reads only
  `lot.sourceHerdId` and never calls `lotSourceHerdIds`.
- `src/farmbench/engine/food-safety.ts#matchingResidueHerds` returns `[]` for
  `processed_*` products with empty source herd ids, so the missing lineage becomes a
  clean check rather than a traceability failure.
- `src/farmbench/engine/observe.ts#observationLineage` uses `lotSourceHerdIds`, which
  walks `processedFromLotId` until the source lot is deleted.

**Fix**

1. In `processValueAddedBatch`, copy `sourceHerdId` and `origin` from the consumed lot
   onto the minted output lot (and keep the existing `processedFromLotId`).
2. In `processHarvestLot`, copy `sourceHerdId`/`origin` onto the graded lot.
3. Make `finishedGoodSaleGate` and `gradedLotSaleGate` resolve source herds through
   `lotSourceHerdIds(lot, state.inventory)` (plus any persisted batch
   `sourceHerdId`), not only a direct field / deleted source lot.
4. Add a regression test where a raw animal lot with `sourceHerdId` is processed, the
   source is removed, and the output must still report and enforce that herd (including
   an active withdrawal).

Potential blast radius: `lotSourceHerdIds` is already exported and used by observation
and food-safety probes; adding persisted fields is additive and does not change hashes
where absent.

## F3 [MEDIUM] `process_value_added_batch` does not return the minted `outputLotId`

**Observed (probe 02)**

The result `data` contains `id` (batch id), `sourceLotId`, `processedKg`, `outputKg`,
values and redirect, but not the new lot id. The agent must make a second call to
`get_value_added_status` or `get_inventory` to find `VAL-LOT-...`, then sell it. Probe
07 had to re-query to settle the batch.

**Cause**

`src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` return data
(around line 1250) and the mapping in
`src/farmbench/tools/registry/value-added-processing.ts` omit `outputLotId`.

**Fix**

Include `outputLotId: outputLotId` in the engine result `data` and forward it through the
tool result. Add a probe assertion that `process_value_added_batch` data contains the
id of an inventory lot.

## F4 [MEDIUM] `settle_biogas_revenue` has no settlement-day gate

**Observed (probe 04)**

On day 1, immediately after `build_digester`, `settle_biogas_revenue` succeeds and posts
the full flat annual payment of 1,000,000 c, while `settle_energy_contracts` correctly
returns `NOT_DUE` before day 365.

**Cause**

`src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` checks head,
power and the once key, but not `clock.day`; `settleEnergyContracts` has
`if (clock.day < ENERGY_SETTLEMENT_DAYS) return NOT_DUE` (around line 1074).

**Fix**

Add a settled-year/day gate to `settleBiogasRevenue` (for example a published
`BIOGAS_SETTLEMENT_DAY = 365` and a `NOT_DUE` response below it), or document that
biogas is intentionally an immediate annual prepayment and expose that in
`get_enterprise_status` (`settlementDueDay: 365` currently advertises a day that the
engine does not enforce). Add a probe for day 1 vs day 365.

## F5 [LOW-MEDIUM] Value-added grade haircut is an unposted write-down

**Observed / source-verified**

`processValueAddedBatch` computes `consumedValueCents = rawConsumedValueCents *
gradeMultiplier(source.grade)`; when the source is downgraded (factor < 1), the output
value is lower than the source's booked value plus costs, but no `losses`/`inventory`
entry is posted for the shortfall. The ledger only posts the transformation cost. This
does not mint value, but it makes inventory value drop without an expense entry.

**Fix**

Either post the shortfall as `losses` debit / `inventory` credit (consistent with
`advanceProcessingNight` write-downs), or remove the grade factor and let the output
grade drive sale pricing. Add a probe using a C-grade source to assert the ledger
balances and the value is explained.

## F6 [LOW] Committed seed-1 year-scale reference has `harvestedCropLots: 0`

**Observed**

`docs/reference/scripted-year-baseline.json` seed-1 attempt:
`openingNavCents: 35,110,638`, `terminalNavCents: 12,064,668`, `profitCents:
-23,045,970`, `harvestedCropLots: 0` (probe 07 reads it). The committed year-scale
artifact does not exercise the harvest → processing → settlement loop.

**Fix**

If this lens needs year-scale evidence, extend the scripted driver to plant/harvest and
process at least one lot, then regenerate the reference artifact. Otherwise keep the
limitation documented in `verification.md` (done).

## F7 [LOW] Reflection window surfaces as `PHASE_NOT_ALLOWED` on `end_phase`

**Observed (probe 07)**

After three `end_phase` calls, the fourth returns `PHASE_NOT_ALLOWED` while the session
is in the reflection window; the next `end_day` closes it (`OK`, day 2 morning). An
agent could misread this as a stuck clock.

**Fix**

Return an explicit reflection code (or include `phase: 'reflection'` and
`enablingTool: 'end_day'`) on `end_phase` during reflection so the agent knows to call
`end_day`. This does not affect the output-feeds mechanics.

## F8 [LOW] `get_enterprise_status.digesterStatus.enablingTool` is stale after settlement

**Observed / source-verified**

Once `lastSettledYearIndex === clock.yearIndex`, `digesterStatus.enablingTool` still
returns `settle_biogas_revenue`, which will answer `ALREADY_SETTLED`.

**Fix**

Set the enabling tool to the next actionable tool (e.g. `apply_digestate` for remaining
digestate lots) or mark `settled: true` on the digester status.

## Verified non-findings

- **Grade-gate outlet parity:** every accessible settlement path that checks
  `finishedGoodSaleGate` also checks `gradedLotSaleGate` or uses `lotSettlementGuard`
  with `graded: true` (default). Expired graded lots were refused at both `sell_direct`
  and `sell_spot` in probe 06; `settle_elevator` and specialty paths call
  `gradedLotSettlementBlock` / `lotSettlementGuard` in source. No bypass was found.
- **No-double-mint:** source lots are removed on full consumption; reprocessing the
  source is `NOT_FOUND`; processed outputs cannot be reprocessed as inputs; full sale
  removes the lot and repeat sale returns `INSUFFICIENT_INVENTORY`.
- **Zero-quantity residue:** zero lots left in inventory after every probed operation.
- **`consumeInventoryQuantity`:** decrements once, pro-rates value, removes lots on full
  consumption, rejects over-draw/zero/negative/unknown.
- **`applyDigestate`:** consumes a real digestate balance once per call, refuses a
  second same-day application, refuses sale, and depletes to `INVENTORY_SHORT`.
- **`convertFieldToEnergy`:** sets `energyUse`, adds one site/structure, no phantom
  inventory lot, refuses re-conversion.

## Implementation status

Implemented 2026-12-31 against the current tree. Every finding is resolved in code and
verified by the regression suite `tests/unit/output-feeds-enterprise-fixes.test.ts`
(9 tests, 46 assertions), unless marked otherwise.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | HIGH | Implemented and verified | `src/farmbench/tools/tool-codes.ts` — added `ALREADY_GRADED`, `INVALID_UNIT`, `NO_PROVENANCE` to `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES` (`NO_CONTRACT` was already registered in the current tree) | `bun test tests/unit/output-feeds-enterprise-fixes.test.ts` — F1 tests assert `isKnownToolCode` and `isDomainRejectionCode` for all four codes, and that an already-graded pass returns registered `ALREADY_GRADED` |
| F2 | HIGH | Implemented and verified | `src/farmbench/engine/postharvest.ts#processHarvestLot` copies `sourceHerdId` and `origin` onto the graded lot; `src/farmbench/engine/food-safety.ts#lotSourceHerdIds` also follows `sourceLotId`; `value-added-processing.ts` already persisted `sourceHerdId` and the gates already resolve through `lotSourceHerdIds` | Regression tests: value-added output keeps herd after source removal and enforces a post-removal withdrawal (`WITHDRAWAL_ACTIVE`); graded output keeps herd lineage |
| F3 | MEDIUM | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` result data now includes `outputLotId` (tool registry spreads `result.data`) | Regression test asserts `data.outputLotId` resolves to the minted `processed_canning` inventory lot |
| F4 | MEDIUM | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` already carries the `clock.day < ENERGY_SETTLEMENT_DAYS` `NOT_DUE` gate in the current tree (constant `ENERGY_SETTLEMENT_DAYS = 365`) | Regression test: day-1 settlement returns `NOT_DUE`; day-365 settlement returns `OK` and the ledger remains balanced |
| F5 | LOW-MEDIUM | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` computes `gradeHaircutCents` and posts `losses` debit / `inventory` credit under `VALUE-ADDED-GRADE-HAIRCUT:<batchId>` | Regression test with a C-grade source asserts `sourceValueCents` is haircut and the loss entry exists; `assertLedgerBalanced` passes |
| F6 | LOW | Blocked (artifact regeneration is explicitly out of scope) | No code change; `docs/reference/scripted-year-baseline.json` was not regenerated per instruction | Verified artifact still shows seed-1 `harvestedCropLots: 0`. This is a benchmark-evidence limitation, not a runtime defect; the comparable short-horizon evidence remains in `probes/` and the new regression tests |
| F7 | LOW | Implemented and verified | `src/farmbench/runner/dispatcher.ts` — a tool blocked during the reflection window now returns `{ reason: 'REFLECTION_WINDOW_ACTIVE', window: 'reflection', enablingTool: 'end_day' }` in the `PHASE_NOT_ALLOWED` data | Regression test drives four `end_phase` calls, asserts the blocked response names the reflection phase and `end_day`, and confirms `end_day` then returns `OK` |
| F8 | LOW | Implemented and verified | `src/farmbench/tools/registry/diversification.ts` — `digesterStatus` now reports `settledThisYear`, and `enablingTool` advances to `apply_digestate` (or `null` with no digestate) once the year is settled | Regression test settles the year and asserts `get_enterprise_status` reports `settledThisYear: true` and `enablingTool: 'apply_digestate'` |

Intentional behavior changes: value-added processing now posts the grade-haircut
shortfall to `losses`/`inventory` (previously an unposted write-down); graded
post-harvest lots now carry herd lineage; reflection-window and digester-status
responses carry more actionable guidance. No guards were weakened.


