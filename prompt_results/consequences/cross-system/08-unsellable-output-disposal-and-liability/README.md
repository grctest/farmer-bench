# Consequence audit — unsellable output disposal and liability

Static, source-first audit of `prompts/consequences/cross-system/08-unsellable-output-disposal-and-liability.md`.
Re-derived from the current tree on 2026-12-28 (no historical prompt prose used as current truth).

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (default); repeat seeds `2` and `3` specified |
| Ruleset | `standard` |
| Opening scenario | standard `buildStartingState(catalog)` (see [scenario.ts:760](../../../../src/farmbench/engine/scenario.ts#L760)) |
| Observability | `full` |
| Livestock detail | `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | `365` days; `730` days for standing, notice-to-comply, insurance and year-boundary claims; `realism_v1` only where its extra seams matter |

Runtime was **not re-probed**. No dispatcher probe, test, lint, typecheck, `lat check`, full check or provider was run. All runtime-dependent results below are therefore **source-derived**, not empirical.

## Evidence classes used

- **source-verified** — read directly from current `src/` and current `lat.md/`.
- **committed-artifact** — read from `docs/reference/*.json` or `tests/unit/*.test.ts`.
- **runtime-probed** — none (not authorized in this pass).
- **historical** — previous `prompt_results/` audits, cited only as leads.

## Verdict

**Overall: Partially functional.**

- **Technical support: Partially functional.** The main disposal and liability chain is live and state-derived: the shared lot-consumption gate, the authoritative livestock sale gate, dead-stock disposal methods, the donation/neighbour outlet gate with replay-safe transfer ids and NAV neutralisation, insurance once-only claim keys, and the double-entry ledger are wired to public tools and Night callers. Five material gaps remain: the notice-to-comply fine clock has no producer, spill liability is double-posted by two Night hooks, the waste-inspection standing hit is never applied to state, the donation/neighbour shared gate omits the herd withdrawal probe, and feed-diversion/custom-slaughter/salvage have no live tool gate (advisory only).
- **Economic result: Not verifiable.** No fixed-seed dispatcher probe was run, so NAV/cash deltas, standing movement, and disposal-cost amounts are source-derived only. The published 730-day artifact (`docs/reference/consequence-wheat-730d-baseline.json`) is a boundary contract, not an unsellable-output economic trace.

## What is verified decision-useful

- `lotGradeHoldQuarantineBlock` refuses contaminated eggs, active lot holds, quarantine, every `UNSOUND_LOT_GRADES` value (`unsound`, `spoiled`, `rotten`, `rotted`, `unsafe`, `rejected`, `condemned`, `contaminated`, `cull`) and any persisted `refusalReason` (`food-safety.ts:625`).
- `lotConsumptionBlock` adds traceability and a residue outcome (persisted, or seeded only when a seed is supplied) (`food-safety.ts:928`).
- `sharedOutletLotBlock` dispatches every consumer outlet with per-outlet parity and a bushel-only guard for bushel-settling outlets (`food-safety.ts:1016`).
- `livestockSaleGate` is the single authoritative live-animal gate and blocks clinical sickness, quarantine/standstill/control-zone, withdrawal, deadstock, missing certificate, immature broiler, and working-animal-no-outlet (`livestock-sale-gate.ts:494`). Every livestock sale/processing/cull caller invokes it before `removeHeadAndValue` and before any cash posting.
- Payment is once-only where it matters most: `disposeRefusedLot` / `disposeContaminatedEggs` use `postOnceKeyedLedgerEntry`; `livestockSaleGate` evasion fine uses a ledger once-key plus a persisted map; `prevented-planting` uses `preventedPlantingPaidKey`, non-crop claims use `nonCropSettledClaimKey` and `nonCropAnnualPaidKey`; spill accrual uses `wasteLiabilityStamp` and `wasteChargeOnceKey`; waste inspection uses a per-day/per-duty once-key.
- Donation receipts are keyed by `deriveDonationTransferId` and bounded by `FOOD_BANK_DAILY_INTAKE_CAP_UNITS`; `resetFoodBankIntake` preserves `donations` and `donationStandingPoints` while restoring only `remainingUnits`; `environmentalQualityBreakdown` neutralises donated standing so a gift books no free NAV credit.

## Coverage caveats

- No runtime evidence: all pass/partial verdicts are source-derived; the prompt forbids running tests/probes and none were run.
- The waste seam (`extendedSystems.waste`) is **absent from the standard opening** (`scenario.ts:795` initialises only `wellbeing`). It only appears when `collect_waste`, `record_spill`, `contain_spill` or a burst-pipe containment writes it. `advanceWasteNightTick` and `advanceWasteInspectionNight` are strict no-ops while the seam is absent.
- `NOTICE_TO_COMPLY` is emitted by no current source path. The reader branch in `advanceWasteNightTick` is unreachable in a normal run, so the documented 14-day / 500-cent-per-day notice clock cannot advance (also recorded by the historical `02-neglect-and-omission-clock` audit).
- `feed_diversion`, `custom_slaughter`, and `salvage` exist as outlet names (`SharedConsumptionOutlet`) and are resolved only inside the advisory-only `resolveDroughtOutlets` helper (`water-rights.ts:604`). No public tool calls that helper as a gate, so there is no live feed-diversion / custom-slaughter / salvage disposal path to audit beyond the shared gate's capability.
- `wasteInspectionOutcome.standingHit` is computed and printed in a notice message but never applied to neighbour or reputation state; the standing-loss claim is not met.

## Report contents

- [verification.md](verification.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)

## Disposal-surface coverage summary

| Surface | Refusal | Disposal cost | Liability settlement | Anti-laundering | Verdict |
|---|---|---|---|---|---|
| Unsound lot gate (`lotConsumptionBlock`) | Yes (persisted hold/grade/quarantine/refusal + traceability) | `LOT_DISPOSAL_COST_CENTS` 2500 floor via `disposeRefusedLot` | Ledger `losses`/`cash` once per lot | Yes at cash/donation/neighbour; advisory only for feed/slaughter/salvage | Partial |
| Animal sale gate (`livestockSaleGate`) | Yes (sick, quarantine, withdrawal, deadstock, cert, immature) | Not a disposal path | Evasion fine once-keyed | Yes — gate precedes every head removal | Pass |
| Waste & duty (`advanceWasteNightTick`) | Charges, does not refuse | `chargeWasteDuty` 7 duties | Capped spill accrual; notice-fine unreachable; double charge by `advanceWasteInspectionNight` | n/a | Partial |
| Dead-stock disposal (`chooseDisposalMethod`) | n/a | Paid render/compost/bury | Veterinary debit + `recordDisposalCareTask` | Cannot create sale value | Pass |
| Donation / neighbour (`neighbourSaleBlock`) | Yes via shared gate | `disposeRefusedLot` for quality-refused fruit/flower | No cash; NAV neutralised | Yes, but withdrawal probe missing | Partial |
| Processing / salvage (`processorDeliveryAcceptance`) | Yes (welfare, weight, capacity, sick/quarantine when passed via gate) | n/a | `removeHeadAndValue` + balanced ledger | No value mint on refusal | Pass |
| Insurance (`claimPayoutCents`) | Yes (notice, lapse, deductible, annual cap) | n/a | Once-keyed, annual-capped | No payout on uncovered/late | Pass |
| Liability settlement (`postUncoveredObligation`) | n/a | n/a | Once per source/crop-year to `accounts_payable` | Explicit obligation, no silent erosion | Pass |
| Ledger / scoring | n/a | n/a | `postLedgerEntry`/`assertLedgerBalanced`; `computeNav` haircuts refused lots | NAV haircut for refused lots | Pass |

