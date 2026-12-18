# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable** (source-only audit; no runtime probe)

## Claim under test

Reconcile a fixed-seed 365-day year through purchase/lease, diesel, depth work, maintenance, repairs and lay-up against seedbed/weed-flush benefits and ending NAV; repeat a second year to prove condition/residue/weed/compaction persist; drive guard paths and confirm `assertStateInvariants`, `postLedgerEntry` and `runTick` hold. Report technical support and economic viability separately; one seed or a reference margin does not prove profitability.

## Evidence matrix

| Aspect | Finding | Exact source symbol / file | Evidence class |
|---|---|---|---|
| Persistence path | `runTick` advances phase, runs systems, then `assertSummaryInvariants` every tick and full `assertStateInvariants` by default | `src/farmbench/engine/tick.ts#runTick` (~L83-116) | source-verified |
| Post-invoke invariants | Dispatcher runs `assertStateInvariants` on post-invoke state + `assertNoCatalogReferences` | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (~L1614-1630) | source-verified |
| Ledger single-writer | `postLedgerEntry` is the balanced-entry authority; `applyEffects` recomputes cash from the ledger; once-key guards on repair/spill/leak/auction | `src/farmbench/engine/ledger.ts#postLedgerEntry` (~L150), `#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry` | source-verified |
| NAV includes machinery + receivables | `scoreFarmRun` machinery bucket = Σ resale; receivables at par; holding + forced-liquidation marks | `src/farmbench/engine/scoring.ts` (~L780-781, ~L952, ~L1291, ~L1370-1383, ~L1724) | source-verified |
| Cross-year persistence | `seedbedYearIndex`, `lastTillageYearIndex`, `layUpThroughYearIndex`, `coldExposureCount` keyed by year; condition/residue/weed/compaction are persisted fields | `crop-operations.ts`, `machinery.ts`, `machinery-system.ts`, `scenario.ts` | source-verified |
| Guard paths fail safely | work-order recoveries, no-till/wet/frozen/broken/cold/auction codes all non-destructive (stage 11) | multiple | source-verified |
| Seed/ruleset/horizon recorded | audit context recorded in README; constants are seed-independent | README.md audit context | source-verified (arithmetic) |

## What is source-verified

- The full technical life cycle of the cultivator is wired across stages 1–11: registration → availability → handler → engine mutation → Night/scheduler → observation → ledger/NAV → invariants. Each named helper in the prompt (`parseEquipmentCatalog`, `EQUIPMENT_OPERATIONS`, `buyMachine`, `leaseMachineCostCents`, `machineryToolEntries`, `applyMachineWear`, `weatherWearMultiplier`, `machineWorkRateFactor`, `machineGrounded`, `GROUNDED_CONDITION`, `checkMachineConfigure`, `machineHoursUntilService`, `breakdownHazard`, `repairDowntimeDays`, `repairQuoteCents`, `repairToolEntries`, `configureToolEntries`, `createMachinerySystem`, `runScheduledMaintenance`, `applyMachineLayUp`, `applyCalibrationConsequences`, `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `applyFieldOperationCompletion`, `machineFuelBurnL`, `dieselQuoteCentsPerL`, `buildObservation`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`) has a live caller and an observable consequence.
- Arithmetic certainties: used cultivator NAV ≈ 261,000¢ vs 630,000¢ price (FC-USED-NAV); starting fleet condition 60 with 600,000¢ catalog anchor; 0-day lead makes immediate acquisition possible; 6-night cold-exposure cap exists.

## What is NOT verifiable in this audit

- No fixed-seed 365-day dispatcher run was executed (operator forbids tests and runtime probes). Source inspection proves wiring and arithmetic, **not** that a seeded path reaches terminal state without harness faults.
- Economic viability of the cultivator is **not established**: neither a reference margin nor one seed proves that preparing seedbeds/weed flushes with this implement is profitable net of diesel, wear, service, repairs and lay-up. The used-acquisition NAV drag is a demonstrated economic defect, but overall entity profitability remains unmeasured.
- A second-year persistence run was not executed; cross-year seams are source-verified only.

## Separate results

| Dimension | Result |
|---|---|
| Technical support | Supported (source-verified wiring across all 12 stages; no runtime success claim). |
| Economic viability | Not established; one Medium economic defect (FC-USED-NAV) identified. |

Back to [index](README.md).
