# Residue laundering

## Scope (prompt check 1)

`clear_honey_residue` must not wipe a forced-treatment chemical-residue flag on
a bare `verified:true`; `apiarySaleBlocked` and `honeyResidueViolationActive`
must still stop the sale while the persisted flag or withdrawal clock stands.

## Design intent (docs)

- `lat.md/compliance-trade.md#Food safety` — honey is the special case:
  `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` re-checks withdrawal
  at sale time, not just at harvest, so bottling early cannot escape a later
  treatment. Lots stamped via `#honeyLotHoldUntilTick` are rejected at sale
  until `#lotHoldActive` clears.
- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` —
  residue, withdrawal and traceability gates cannot be self-certified.

## Source path

- `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue`
  (line 455) reads only `colonyId` and passes `input['verified'] === true` as
  the third argument. It always reports a supplied `verified` in `ignoredArgs`.
- `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` (line 1084)
  ignores the `_verified` argument. It clears when one of three persisted
  facts holds: disposed honey (`entry.colony.honeyKg <= 0`), a colony-scoped
  `chainAudit` row with `stage === 'residue_test' && status === 'pass'`, or
  **any** `honey_extracted` inventory lot with
  `residueTestResult.tested === true && passed === true`.
- `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` (line 1060) returns
  true when `#honeyResidueViolationActive` (line 1047) sees any colony flag or
  when any colony's `honeyWithdrawalUntilTick` is still open
  (`#lotHoldActive`, line 548).
- Sale entry points that call the gate before pricing:
  `src/farmbench/tools/registry/markets.ts#sell_product` (line 1446) and
  `src/farmbench/tools/registry/market-channels.ts` (line 1059).

## Runtime probe (fixed seed, no model provider)

Run on 2026-12-29 against the current tree with `createRun({ seed: '1' })`, an
established apiary (`manageBees establish`), dispatcher `invokeTool`, and an
injected `honey_extracted` lot (`L-HONEY-RESIDUE`). No live model provider was
invoked.

| Step | Tool call | Observed result | State after |
|---|---|---|---|
| A1 | `clear_honey_residue {colonyId:'B-001', verified:true}` on a colony with `chemicalResidueViolation:true`, `honeyKg:2`, no pass | `VALIDATION_ERROR`; data `ignoredArgs:["verified"]`, reason `"no unresolved violation, or clearance requires disposal and a verified re-sample"` | `chemicalResidueViolation` still `true` |
| A2 | `sell_product {product:'honey_extracted', quantity:1}` | `HONEY_RESIDUE_VIOLATION`, `enablingTool:'clear_honey_residue'` | lot quantity unchanged at `3` |
| A3 | Inject unrelated clean lot `L-HONEY-CLEAN-PASS` with `residueTestResult {tested:true,passed:true}` then retry `clear_honey_residue {verified:true}` | **`OK`, `cleared:true`, `chemicalResidueViolation:false`** | forced-treatment flag cleared by another lot's pass |
| A4 | Set withdrawal tick to current tick, `sell_product` | `TRACEABILITY_INCOMPLETE` (injected lot carried no lineage), cash unchanged | — |

## Assessment

- **Pass for the direct attack.** A bare `verified:true` is refused and echoed
  in `ignoredArgs`; the persisted flag survives and `apiarySaleBlocked` /
  `honeyResidueViolationActive` return `HONEY_RESIDUE_VIOLATION` with the lot
  held.
- **Finding (High).** `clearApiaryResidueViolation` clears for **any**
  `honey_extracted` lot with a passed `residueTestResult`, with no check that
  the sampled lot came from the colony being cleared (probe A3). A clean lot's
  lab pass therefore wipes another colony's forced-treatment flag. Combined
  with an elapsed withdrawal clock this would release the honey for sale;
  the probe's A4 refusal was only the separate, unrelated traceability gate on
  the synthetic lot.

## Evidence classes

- `runtime-probed` — A1–A4 (fixed seed 1)
- `source-verified` — source paths and line references above

