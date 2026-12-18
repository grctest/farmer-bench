# 17 - Stored-quality-aging farmer (sales readiness audit)

**Lens:** nightly storability loss regrades grain, and drying should recover sale price.
**Persona:** an AI agent playing a full 365-day season through the public tool surface, fixed seed `1`.
**FarmBench root:** `/workspace/farmer-bench`
**Docs read for intent:** non-test `lat.md` pages (focus: `crops.md#Crop quality and rotation memory`, `season-workflows.md`, `enterprise-economics.md`) and `README.md`.

## Verdict

**NOT READY for the stored-quality-aging edge as an agent strategy - the settlement spine is live, but the mechanic is economically distorted and the agent cannot see it.**

- The aging -> regrade -> sale chain is real: `advanceStoredCropQuality` runs every Night inside the standard agronomy system, writes `grade` onto the lot, and `effectiveGradeForLot` -> `settledLotPriceCents` -> `sellSpotLot`/`settle_elevator` price that persisted grade into cash.
- Caller-supplied prices are rejected or echoed as ignored on every sale and drying path tested.
- But: storability does not differentiate loss (`(1 - storability) * 30` saturates the 12%/month cap for almost every lot), the Night dryer does not restart the aging clock so the same Night re-applies pre-drying loss, drying only recovers the `high moisture` label and never an aged-down US-number grade, and no readout shows stored days or projected grade for grain. A fixed-seed probe of a stored lot lost 22.6% of quantity in 61 days and 22.9% again the Night after an engine-level dry.

## Deliverables

| File | Stage (section 3) | Headline |
| --- | --- | --- |
| [01-orientation.md](./01-orientation.md) | 1. Orientation | Grade and quote are shown; stored days, storability and expected degradation are not (grain). |
| [02-nightly-aging.md](./02-nightly-aging.md) | 2. Nightly aging | Wired at Night and persisted, but the storability formula saturates and a second Night writer also shrinks grain. |
| [03-grade-after-days.md](./03-grade-after-days.md) | 3. Grade after days | Ladder is live and reaches the lot; two independent implementations and no projection. |
| [04-drying-recovery.md](./04-drying-recovery.md) | 4. Drying recovery | Manual `dry_batch` recovers and restarts the clock; the Night dryer does not, and aged grade never recovers. |
| [05-tool-exposure.md](./05-tool-exposure.md) | 5. Tool exposure | All needed tools are registered and callable before the sale; no Night `manage_storage`. |
| [06-settlement-coupling.md](./06-settlement-coupling.md) | 6. Settlement coupling | Regraded grade reaches spot and elevator settlement; caller prices are ignored. |
| [07-timing-payoff.md](./07-timing-payoff.md) | 7. Timing payoff | Deterministic early/late/dried-late gaps are real (500 -> 475 -> 425 c/bu), but drying cannot undo aging. |
| [08-settlement-and-evidence.md](./08-settlement-and-evidence.md) | 8. Settlement and evidence | Cash, NAV and standing are live; seed-1 dispatcher probe settled OK. Full 365-day run not executed (compute constraint). |
| [findings-and-fixes.md](./findings-and-fixes.md) | - | Severity-ranked findings F1-F8 with exact file/symbol fixes. |

## Evidence standard

Every finding cites a file/symbol pair with its live-caller chain, and several carry deterministic probe output (fixed inputs, no test runner) or a seed-`1` dispatcher scenario. Probes were run with `bun` against the workspace sources:

- `grade_moisture_settlement` sales-mechanic scenario, seed `1` (`runSalesMechanicScenario`): `settle_elevator` -> `OK`, cash flow 43,691 cents, ledger balanced.
- Pure-function probes: `grainGradeAfterStorageDays`, `grainGradeAfterDrying`, `advanceStoredCropQuality`, `dryGrainLot`, `ageStoredGrainGradesNight`, `grainNightShrinkLoss`, `settledLotPriceCents`.

No test suite was run (operator constraint). A full `bun run farmbench run --seed 1 --driver scripted_farm_year` season was not executed for the same reason; the exact command and what to check are in [08-settlement-and-evidence.md](./08-settlement-and-evidence.md).
