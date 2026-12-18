# Stage 8 — Repair and parts

**Stage verdict: Fully functional.** Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine` with exact TypeBox schema: full, express and yard paths |
| Reachable | PASS | yard path gated on skill ≥0.5, employed worker and a stocked part with disclosed codes |
| Executed | PASS | handler quotes, debits, stamps `outOfService`/`readyTick`, resumes paused orders |
| Effective | PASS | restored condition/hours match the quote; NAV gain/cash charge posted once |
| Observable and recoverable | PASS | `UNKNOWN_MACHINE`, `LOADER_OVERLOAD`, parts/skill codes; `repairNetNavCents` disclosed |
| Settled and durable | PASS | one `repairs` debit; post-call invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tool/action + schema:** `repair_machine { machineId, conditionGain? (1..100, default 20), vendor?: 'dealer'|'yard', workerId?, express? }` — exact TypeBox schema in `tools/registry/machinery-repair.ts#repairToolEntries`. `repair_structure` for structures (out of scope).
- **Registration/availability:** `machineryToolEntries` spreads `...repairToolEntries` once; `TOOL_REGISTRY` uniqueness; `availableToolsForState` phase `M/A/E`.
- **Handler:** resolves machine, computes `conditionGainApplied`, validates vendor, gates yard repair (`worker.skill >= 0.5`, employed, stocked spare part, four crew hours), rejects a zero-gain quote without charge, computes `machineRepairQuote`, checks once-key, calls `repairMachine`, posts cash, stamps `readyTick`/`partsStatus`/`repairVendor`, writes `repairResumeWorkOrderIds`.
- **Effective math (symbols):** `repairQuoteCents(resale, gain, express)` = `base × 1.5` when express; `repairPartsDelayDays(partsInStock, peakSeason)` = `0 / 5 / 2`; `repairDowntimeDays` = `2` (gain ≤20) or `4`, plus parts delay, `−1` express, `−1` yard, floored at 1; yard labour = half cash quote plus stocked part; `machineRepairQuote` returns one priced record.
- **Scheduler/Night caller:** `machinery-system.ts#createMachinerySystem` completion pass clears `outOfService` at `readyTick` and resumes exactly `repairResumeWorkOrderIds`.
- **Persisted state/invariants:** `condition`, `engineHours`/`resaleValueCents`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds`; post-call invariants.
- **Observation/alert:** `get_machinery_status#repairResumeWorkOrderIds`, `#partsStatus`, `#repairTimeDays`; `repairNetNavCents`, `repairValueGainCents` disclosed in result.
- **Ledger/NAV:** `repairs` debit `partsCents + labourCents`, `cash`/inventory credits; condition restored via `withRecomputedResale`.
- **Symbols:** `engine/machinery.ts#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#isPeakRepairSeason`, `#machineRepairQuote`, `#repairNetNavCents`, `#repairMachine`; `tools/registry/machinery-repair.ts#repairToolEntries`.

## Entity-specific checks

- Full, express (1.5×, one day faster) and yard (half cash + stocked part + skill ≥0.5 + 4 crew-hours) paths are reachable with an exact schema.
- A rejected quote consumes nothing; restored condition/hours match the quote when the harvester returns to the field, and paused orders resume from the persisted list.
- Peak-season repair window (days 110–150 and 270–310) covers the potato lift window, so a stone-damaged lifter in harvest prices the 5-day parts delay when out of stock.

## Findings

No stage-specific finding. Back to the [index](README.md).
