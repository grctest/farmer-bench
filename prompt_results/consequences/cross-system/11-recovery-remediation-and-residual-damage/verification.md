# Verification

Run identity: seed 1 (repeats 2, 3), ruleset `realism_v1` (sole), opening `standard`, observability `full`, livestock detail requested `herd` (engine `individual`), perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for residual/re-sale/year-boundary).

## Method

Source-only reads of engine and tool modules; caller checks by content search. No app, dispatcher probe, tests, lint, typecheck, `lat check` or provider was run. Prior prompt_results were not used as current truth.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Treatment records withdrawal and blocks sale | read `livestock-health.ts#recordTreatment`, `#checkLivestockSaleAllowed`; `livestock-sale-gate.ts` | pass |
| Per-head withdrawal stamps are read by the gate | read `livestock-cohorts.ts:747, 1883`, `registry-livestock-husbandry.ts:1123-1138` | pass |
| Cleaning one sprayer cannot erase another's debit | read `sprayer-hygiene.ts#cleanSprayer` (610-633) | pass |
| Sale-side residue refusal is wired | grep `sprayResidueRefusal`, `RESIDUE_REFUSAL` | **fail** (F11-02) |
| Repair quote equals posted cash | read `machineRepairQuote`, `machinery-repair.ts:413-439` | pass |
| Repair cost tracks restored value | read `dealerRepairQuoteCents` vs `shop.ts:325-328` | **fail** (F11-01) |
| Drying conserves dry matter and re-grades | read `drying.ts#dryGrainLot`, `#effectiveGradeForLot` | pass |
| Drying charged once | read `dryerBatchOnceKey` | pass |
| Replant keeps field history/window | read `applyPlantCompletion`, `field-history.ts` | pass |
| Partial head removal conserves value | read `removeHeadAndValue` contract | pass |
| Block removal does not mint capital | read `removeBlock` (1339-1400): carried salvage, same-year charge, lien guard | pass |
| Failed residue result is terminal without a re-sample | read `food-safety.ts:858-906`, `#residueTestOutcome`, `#clearApiaryResidueViolation` | **gap** (F11-03) |
| Residue NAV capped and applied once per lot | read `scoring.ts:588-593, 740-765` | pass |
| Custom work exactly once | read `finance.ts:228-243` | pass |
| Prevented planting exactly once | read `insurance-engine.ts:574-640` | pass |
| Caller grade/condition discarded | read `tool-validation.ts#callerAttestationIgnoredArgs`, `LOT_OUTLET_OVERRIDE_KEYS` | pass |
| Year boundary keeps residual state | read field/herd/machine/lot readers | pass |

## Replay and year-boundary assertions (source-derived)

- Repair replay in the same job window: `REPAIR_ALREADY_PENDING` or `ALREADY_SETTLED`.
- Shop completion replay: `ALREADY_CONTAINED`.
- Rinsate replay: `ALREADY_CONTAINED` by per-machine/day id.
- Drying replay: fuel/fee once key.
- Prevented-planting replay: `pp_paid:` marker.
- Across day 365: treatment rows, per-head withdrawal days, contamination maps, wear/hours, job records, perennial history and residue results are unchanged; only elapsed ticks reduce the remaining withdrawal.

## Authorized probe evidence

None. No probe was authorized.

## Not re-probed

- Post-recovery sale prices, exact seeded draws, 365/730-day hashes.
- Whether a specific opening farm reaches condition 0 or a failed residue test within a year.
- Runtime absence of harness faults on a second cycle.
