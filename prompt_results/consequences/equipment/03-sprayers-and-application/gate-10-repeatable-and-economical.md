# Gate 10 — Repeatable and economical

**Evidence class: source-verified (no runtime probe).**

## Second-season / year-boundary behavior

- The sprayer hygiene seam is not year-scoped: residue, contamination, storage shelf life, rinsate history and notices survive a year rollover. `calibrationDays` and machine `engineHours`/`condition` persist. `weedResistance.factor` persists while `sameModeStreak` resets per year. `field.herbicideCarryover` persists.
- `field.sprayRateYearIndex` resets the annual seasonal rate cap (intentional).
- `layUpYearIndex`/`layUpThroughYearIndex` give winter protection through the following spring; `machineLaidUpForYear` matches the current year only.
- No code path resets residue/contamination/debt on rollover.

## Guard paths fail safely

- `machineCapabilityVerdict` refuses missing/frozen/grounded/lain-up/undelivered/overdue machines before any field effect.
- `createSprayWorkOrder` returns the unmodified state on every refusal (verified each return branch).
- `sprayer-hygiene.ts` handlers return `{ok:false, code}` with unchanged state.
- `settleMachineSpills` and `settleMachineFireCleanupsAtNight` defer with notices when cash is short (no partial posting).
- `completeReadyRepairs` resumes persisted `repairResumeWorkOrderIds` only.

## Economy (support vs. viability)

- Recurring costs are explicit: calibration worker-hours (owner hours/wages), cleanout 4000c, legal rinsate 1500c, storage 1200c/L, lay-up + repair costs, fuel (12 L/h self-propelled), and insurance/liability via waste.
- Support costs are bounded (caps, once keys) and do not manufacture NAV (`machineMaintenanceCostCents` floors at the NAV uplift, repair quotes from full-condition basis).
- A second season terminates without harness faults in principle: optional seams are canonically omitted when unused (`hygieneFor` undefined → no-op changeover, no residue), so no-op runs stay byte-identical; used runs have explicit caps and FIFO slices.

## Economical caveats (source-verified)

- `sprayer_self_propelled` purchase price 14 000 000c, used 7 350 000c, lease 315 000c/month; `sprayer_pull_60ft` 2 200 000c / 1 155 000c / 49 500c. Both rows are `provenance: estimate / low` — provisional magnitudes, so the economic viability comparison is not calibrated.
- Fuel burn for the self-propelled unit is `12 L/h` (catalog), and `machineFuelBurnL` applies calibration + weight + quality + terrain uplift correctly.
- The `sprayer_pull_60ft` has `fuel_l_per_hour: null`; it burns against the tractor's tank, which is correct for a tractor-fed implement.

## Repeatability caveats

- Because `sprayResidueRefusal` and boom-spill helpers are dead, repeated runs exercise the gates only where the code path actually calls them; a second season will not observe residue-driven refusals.
- `sprayEfficacyForField` only reads the last completed spray order, so repeated passes lose earlier efficacy history.

## Outcome

**Met** for repeatability and guard-path safety; economic magnitudes remain provisional/estimate.
