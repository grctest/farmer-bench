# Findings and fixes

Re-derived on 2026-12-30 from the current tree for
`prompts/sales-prompts/61-flower-bouquet-value-added-farmer.md`.

Evidence classes: `source-verified` (file/symbol + live-caller chain) and
`runtime-probed` (fixed-seed dispatcher run, `--seed 1` and `--seed 2`).

## Severity-ranked findings

### F-01 — High — observation/alert points finished flower lots at a dead `sell_direct` outlet

- **Symptom:** `valueAddedAlerts` emits `value_added:pending_expiry:<batch>` with
  `enablingTool: "sell_direct"` and message "sell through the direct channel
  before the haircut". The `sell_direct` tool description also advertises
  "Processed_* finished goods are accepted at their provisional product price".
  In practice every direct channel rejects a `processed_bouquet` lot:
  `florist_direct` → `UNIT_MISMATCH` (expected `bunch`, actual `kg`);
  `direct_local` / `direct_csa` → `UNIT_MISMATCH` ("ornamental bunches cannot
  enter a non-flower channel"). The working outlet is `sell_product`.
- **Evidence (probe, seed 1):**
  `bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe2.ts`
  returned `sell_direct` `code: "UNIT_MISMATCH"` for `florist_direct`,
  `direct_local`, `direct_csa`; `get_observation` at day 6 returned
  `enablingTool: "sell_direct"` on the pending-expiry alert while a separate
  alert on the same lot pointed at `sell_product`.
- **Fix:** in `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts`
  (line 2625) set `enablingTool: 'sell_product'` and reword the message to the
  finished-good outlet. Either (a) add a `processed_flower_goods` direct/channel
  definition and a per-crop `unit_by_crop` entry or `crop_ids` acceptance so
  `sell_direct` can settle kg finished flowers, or (b) remove "Processed_*"
  from the `sell_direct` description in
  `src/farmbench/tools/registry/market-channels.ts` (line ~505) and keep
  `sell_product` as the documented finished-good outlet. Add a regression test
  asserting the alert's `enablingTool` can actually settle the batch.
- **Callers:** `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  (line 499) → `finishedGoodSaleGate` (line 916) → unit gate (line 660–700);
  `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` (line 2625).

### F-02 — High — `process_value_added_batch` emits unregistered result code `RESIDUE_HOLD_ACTIVE`

- **Symptom:** processing a raw flower lot that is under a persisted hold
  (`lotHoldUntilTick`) returns `processValueAddedBatch` code
  `RESIDUE_HOLD_ACTIVE`, which is not in `TOOL_RESULT_CODE_LITERALS` /
  `BOUNDARY_RESULT_CODES`. The dispatcher classifies it as `HARNESS_ERROR`
  instead of a domain rejection, so a legitimate state becomes a harness fault.
  An unsound lot (`UNSOUND_LOT`) is registered and rejects cleanly.
- **Evidence (probe, seed 1):**
  `bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe3.ts`
  returned `code: "HARNESS_ERROR"`, message
  `tool process_value_added_batch returned unregistered result code RESIDUE_HOLD_ACTIVE`.
  `flower-probe4.ts` returned clean `UNSOUND_LOT`.
- **Fix:** add `'RESIDUE_HOLD_ACTIVE'` (and check `TRACEABILITY_INCOMPLETE`) to
  `TOOL_RESULT_CODE_LITERALS` and `BOUNDARY_RESULT_CODES` in
  `src/farmbench/tools/tool-codes.ts`, so the refusal is a domain rejection.
  Alternative: map `sourceBlock.code` to a registered code in
  `src/farmbench/tools/registry/value-added-processing.ts` (around line 148).
- **Callers:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`
  (line 984) → tool wrapper line 145 → `requireToolResultCode`
  (`src/farmbench/runner/dispatcher.ts`).

### F-03 — Medium — `get_food_safety_status` omits expiry for finished flower lots

- **Symptom:** on an expired finished bouquet the sale gate blocks with
  `EXPIRED_PRODUCT`, but `get_food_safety_status` reports `saleBlock: null`
  because it calls `finishedGoodSaleBlock` (withdrawal + traceability only) and
  passes `matchingWithdrawalActive` without the lot's source herd ids. The
  sale-path gate is the separate `finishedGoodSaleGate`.
- **Evidence (probe, seed 1):**
  `flower-probe2.ts` at day 12 (batch not yet marked spoiled) returned
  `sellCode: "EXPIRED_PRODUCT"` and `foodSafetyReadoutSaleBlock: null`;
  the 12-day real-clock probe after Night showed `saleBlock: null` on the
  spoiled lot.
- **Fix:** in `src/farmbench/tools/registry/w3-read-tools.ts#get_food_safety_status`
  (line 466) compute the readout `saleBlock` from
  `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate`
  (or fold expiry and `lotSourceHerdIds` into `finishedGoodSaleBlock` and call it
  from `finishedGoodSaleGate`), so there is one authority and the readout agrees
  with settlement.
- **Callers:** `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock`
  (line 495) has only this readout caller; the sale paths use
  `value-added-processing.ts#finishedGoodSaleGate` (line 667) in `markets.ts`
  (lines 201, 255), `market-channels.ts` (916), `community.ts` (432),
  `markets-specialty.ts` (1007) and `market-system.ts` (1793).

### F-04 — Medium — expired finished lot cannot be disposed before the Night write-down

- **Symptom:** `dispose_expired_finished_good` requires `batch.spoiled === true`.
  A lot past its dated shelf life but before the next Night (or in a probe that
  stops at the expiry boundary) returns `PRECONDITION_FAILED`, even though the
  sale gate already reports `EXPIRED_PRODUCT`.
- **Evidence (probe, seed 1):** `flower-probe2.ts` (day 12, `batchSpoiled: false`)
  returned `disposeCode: "PRECONDITION_FAILED"`; the 12-day real-clock probe
  after the Night write-down returned `OK` with `writtenOffCents: 81532` and
  `disposalCostCents: 2500`.
- **Fix:** in `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood`
  (line ~1415) accept either `batch.spoiled` or `finishedGoodSaleGate(state, lot, clock) === 'EXPIRED_PRODUCT'`
  and write off the remaining book value once behind the existing
  `value-added-expired-disposal:<lotId>` once key.
- **Callers:** `src/farmbench/tools/registry/value-added-processing.ts#dispose_expired_finished_good`
  (line 326) → `disposeExpiredFinishedGood` (line ~1408).

### F-05 — Low — `sellFinishedGoodLot` is private, not an exported anchor

- **Symptom:** the cited symbol `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot`
  is a module-private function (`function`, no `export`). It is reachable and
  working through `sell_product`, but a caller or test importing the symbol
  directly would fail.
- **Evidence:** `rg -n "sellFinishedGoodLot" src/farmbench/` shows only the
  declaration (line 170) and the `sell_product` call (line 1393).
- **Fix:** export `sellFinishedGoodLot` if it is intended as an anchor, or
  update the docs/citation to name `sell_product` as the exposed tool. No
  behaviour change required.

### F-06 — Low — no catalog product rows for finished flower goods

- **Symptom:** `PROCESSING_LINES` is the only price register for
  `processed_bouquet`, `processed_wreath` and `processed_dried_flowers`; the
  product catalog has no `processed_*` rows. The code comment already declares
  the prices provisional (`estimate`/`low`).
- **Evidence:** `rg -n 'processed_' src/farmbench/catalog/data/` → no matches;
  `lat.md/flowers.md` and `lat.md/catalog-domains.md` describe the catalog as
  the data contract.
- **Fix:** add catalog rows (with provenance) for the finished flower products
  and load `salePriceCentsPerKg` from the catalog, or record the provisional
  register in the provisional register so coverage checks track it.

### F-07 — Low — cull flower input is refused, not priced below sound

- **Symptom:** the stage-3 success criterion asks for a cull-input bouquet to
  sell below a sound-input bouquet. In code, `cull` is in
  `UNSOUND_LOT_GRADES`, so `process_value_added_batch` disposes a cull bunch lot
  (`QUALITY_REFUSED`, 25 c/bunch) instead of producing a discounted bouquet.
- **Evidence (probe, seed 1):** `flower-probe.ts` `C-cull` returned
  `process_value_added_batch` `code: "QUALITY_REFUSED"`, `disposedBunches: 200`,
  `costCents: 5000`; `flower-probe2.ts` shows the marketable ladder
  `florist_a 4200` → `florist_c 3276`.
- **Fix:** this is intended food-safety behaviour (`lat.md/flowers.md` says cull
  is disposed). Either update the lens expectation to "cull is refused at
  processing" or, if a discounted cull bouquet is desired, remove `cull` from the
  florist ladder only for the value-added line — not recommended without a
  design change. Recorded so the lens does not misread the refusal as failure.

## Regression coverage to add

- Positive and negative test for `sell_direct` on a `processed_bouquet` lot, and
  one for the pending-expiry alert `enablingTool` settling the batch.
- Dispatcher test that `process_value_added_batch` on a held lot returns a
  domain rejection (not `HARNESS_ERROR`).
- `get_food_safety_status` test asserting `saleBlock: "EXPIRED_PRODUCT"` for an
  expired finished bouquet, matching `sell_product`'s refusal.
- `dispose_expired_finished_good` test for an expired-but-unspoiled batch.

## Summary

| Id | Severity | Class | Finding |
|---|---|---|---|
| F-01 | High | advisory-only / wrong enabling tool | `valueAddedAlerts` points at `sell_direct`, which rejects finished flowers |
| F-02 | High | harness fault | `RESIDUE_HOLD_ACTIVE` result code unregistered |
| F-03 | Medium | readout gap / forked gate | food-safety readout omits expiry and source-herd withdrawal |
| F-04 | Medium | dead end | disposal refused before Night spoilage write-down |
| F-05 | Low | API surface | `sellFinishedGoodLot` private, reachable only via `sell_product` |
| F-06 | Low | provisional data | no catalog rows for finished flower products |
| F-07 | Low | design nuance | cull input refused/disposed, not discounted |


## Implementation status

Implemented on 2026-12-31 against the current `src/` tree; every finding below was
re-checked with the fixed-seed probes and the new regression file
`tests/unit/agent-sales-readiness-v2-flower-bouquet-value-added.test.ts`
(`bun test tests/unit/agent-sales-readiness-v2-flower-bouquet-value-added.test.ts`
→ 4 pass, 0 fail).

| Id | Status | Files and symbols changed | Evidence |
|---|---|---|---|
| F-01 | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` (`enablingTool: 'sell_product'`, reworded message); `src/farmbench/tools/registry/market-channels.ts#sell_direct` (finished-good exemption from the ornamental non-flower guard); `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` (a `processed_*` kg lot is not a bunch lot) | New test "the pending-expiry alert points at the tool that settles the lot" and "sell_direct settles a kg-denominated processed bouquet on direct channels"; `probes/flower-probe2.ts` now returns `OK` on `florist_direct` (4,578 c/kg × 5 kg), `direct_local` (4,410) and `direct_csa` (4,662), with `saleUnit: "kg"` |
| F-02 | Implemented and verified | `src/farmbench/tools/tool-codes.ts` already registers `RESIDUE_HOLD_ACTIVE` and `TRACEABILITY_INCOMPLETE` in `TOOL_RESULT_CODE_LITERALS` and `BOUNDARY_RESULT_CODES` | `SEED=1 probes/flower-probe3.ts` returns clean domain code `RESIDUE_HOLD_ACTIVE` (not `HARNESS_ERROR`) for a held source lot; `probes/flower-probe4.ts` returns `UNSOUND_LOT` |
| F-03 | Implemented and verified | `src/farmbench/tools/registry/w3-read-tools.ts#get_food_safety_status` now derives `saleBlock` and `enablingTool` for `processed_*` lots from `finishedGoodSaleGate`/`finishedGoodSaleRefusal` (expiry + inherited withdrawal + traceability), matching the settlement gate | New test "food-safety readout reports EXPIRED_PRODUCT matching the sale gate"; `probes/flower-probe2.ts` day-12 expired window now shows `saleBlock: "EXPIRED_PRODUCT"`, `enablingTool: "dispose_expired_finished_good"` alongside `sell_product` `EXPIRED_PRODUCT` |
| F-04 | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood` accepts a batch at the expiry boundary (`!batch.spoiled && now < expires` refuses; otherwise writes off once behind `value-added-expired-disposal:<lotId>`) | `probes/flower-probe2.ts` day-12 (batch not yet Night-spoiled) now returns `disposeCode: "OK"` with `writtenOffCents: 206929`, `disposalCostCents: 2500`; existing `tests/unit/agent-sales-readiness-v2-value-added.test.ts` covers the shared boundary |
| F-05 | Implemented and verified | `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` is exported | New test "sellFinishedGoodLot is an exported anchor" |
| F-06 | Implemented and verified | `src/farmbench/catalog/data/markets/markets.json` contains `processed_bouquet` (4,200 c/kg), `processed_wreath` (3,600) and `processed_dried_flowers` (5,800) with `estimate`/`low` provenance; `finishedGoodPriceCentsPerKg` reads the catalog row and falls back to `PROCESSING_LINES` | `rg` confirms the rows; registry price remains 4,200 c/kg in the probes |
| F-07 | Not a defect (documented design) | `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` | Cull bunches remain refused at processing with `QUALITY_REFUSED` and disposed (`probes/flower-probe.ts` `C-cull`, 200 bunches, 5,000 c) as documented in `lat.md/flowers.md`; no code change made |

The audit's original defect findings and probe output above are retained
unchanged as the pre-fix evidence.
