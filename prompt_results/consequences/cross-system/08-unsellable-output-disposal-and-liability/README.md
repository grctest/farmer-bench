# Consequence audit 08 - unsellable output disposal and liability

## Scope

What happens to condemned, contaminated, spoiled, unsafe or otherwise unsellable output and the liabilities attached to it: refusal at every outlet, paid disposal, donation, feed diversion, salvage, processing, insurance, waste duties, spill liability, notices, fines, standing and NAV. The audit follows the prompt's 12-step causal chain and the ten gates in `prompts/consequences/cross-system/08-unsellable-output-disposal-and-liability.md`. Production, sales pricing and weather are treated only as coupling paths.

## Run identity

- Seed `1`; repeat seeds `2` and `3` for chain rows.
- Horizon 365 days; 730 days for standing, notice-to-comply, insurance and year-boundary claims.
- Observability `full`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`.
- Livestock detail `herd` (audit-prompt default). Note the documentation conflict: `lat.md/livestock.md` states the single fixed mode is `realism_v1` with `individual` detail from `src/farmbench/engine/run-config.ts#resolveRunConfig`, and that the CLI exposes no ruleset/detail switch. The prompt default names `standard`/`herd`. Runtime is not re-probed in this audit, so both statements are recorded and no runtime claim is made about which mode a fresh run resolves.
- Opening scenario: the canonical opening farm produced by `src/farmbench/engine/scenario.ts#buildStartingState`; concrete lot/herd ids are dynamic persisted values and are quoted by their source id formats rather than invented here.
- Runtime is **not re-probed**: no probe was authorized, and no tests, lint, typecheck, `lat check`, full checks or live model providers were run.

## Evidence classes

Every material claim is labelled one of:

- **source-verified** - read directly in `src/farmbench/**` during this audit.
- **committed-artifact** - `lat.md/**`, `README.md`, `CHANGELOG.md` or other checked-in artifacts.
- **runtime-probed** - none. No probe was run.
- **historical** - prior `prompt_results/**` reports; leads only, never current truth.

## Overall verdict: Partially functional

The refusal-and-liability architecture is real and mostly single-authored: one shared lot gate (`src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`), one animal sale gate (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`), once-keyed disposal postings (`src/farmbench/engine/food-safety.ts#disposeRefusedLot`, `#disposeContaminatedEggs`, `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood`), a per-tick capped spill accrual whose remainder now carries (`src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, `#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS`), capped insurance indemnity (`src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents`, `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`) and replay-safe donation ids (`src/farmbench/engine/community.ts#deriveDonationTransferId`). Several consequences are incomplete: the notice-to-comply fine branch has no notice producer, the waste inspection's standing hit is displayed but never applied, donation and neighbour outlets omit herd treatment withdrawal, and the pollution rider cap is never consumed.

## Technical-support result: Partially functional

- Working: refusal codes are structured and registered; blocked lots pay zero and post an integer-cent disposal where a disposal tool exists; livestock sale refusal precedes head/value removal; `removeHeadAndValue` enforces `valueRemoved + remaining === startingValue`; prevented-planting settlement re-checks planted acres and pays once per policy/event/year; non-crop claims require recorded loss evidence, notice in window, coinsurance and a settled key; ledger postings are balanced and replay-guarded; snapshots are canonical and hash-verified.
- Gaps: `NOTICE_TO_COMPLY` is never created by any engine path, so `noticeFineCents` settlement is dead; `wasteInspectionOutcome.standingHit` never reaches standing state; the shared refusal names `sample_lot`/`get_food_safety_status` as recovery tools, but neither clears a grade, hold or quarantine; `enableDisposalCompounding` is declared and validated but never read.
- No harness fault was found in the audited paths by source reading; this is not runtime evidence.

## Economic result: Partially sound

- No cash mint was found on a condemned path. Refused lots settle at zero; donation standing is neutralized in `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`; processor delivery removes head/value proportionally and books a receivable; disposal is always a cost.
- Weaknesses: `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents` subtracts the full rider cap from every spill penalty and never depletes the cover, so one 10%-of-cap premium buys repeated cover. Waste duties and Night spill fines use direct cash credits rather than `payOrAccrue`/`postUncoveredObligation`, so cash can go negative without an explicit payable. A missed waste collection has a notice but no priced duty. Nine of the eleven published waste duties can never be marked missed by the Night inspection.

## Coverage caveats

- No runtime replay, probe, second-season execution or provider run: all dynamic settlement claims are source-derived.
- Dynamic ids are given as formats derived from source (for example `SP-<n>`, `donation-<year>-<day>-<neighbour>-<sourceId>`, `disposalSettlementKey(herdId, movementId)`), never as invented values.
- `feed_diversion`, `custom_slaughter` and `salvage` exist as `SharedConsumptionOutlet` names and in the advisory `resolveDroughtOutlets` projection; no public lot-moving outlet consumes them. `insurance` and `collateral` have live consumers.
- Prior reports in this folder are historical leads only; see `findings-and-fixes.md` "Resolved since prior audit".
