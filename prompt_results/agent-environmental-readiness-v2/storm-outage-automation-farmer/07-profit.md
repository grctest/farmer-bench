# Stage 7 - Profit

Question: does a fixed-seed 365-day year reward continuity and punish unhandled outages, or are storms cosmetic?

Evidence class: source-verified plus committed artifact. Runtime: not re-probed.

## What works

- **Outages have real economic consequences in source.** Automation rules skip with recorded reasons (`src/farmbench/engine/automation.ts:586-600,713-717,767-775`), generator fuel is posted to the ledger (`src/farmbench/engine/power-system.ts:395-410`), unmitigated outage incidents post losses at Night (`src/farmbench/engine/emergency-response.ts:607-720`), and a terminal outage writes down automation capital through `powerContinuityCents` (`src/farmbench/engine/scoring.ts:718-722`).
- **A damaging year is a real scenario.** `compound_disaster_year` arms `hail_replant_squeeze` at opening and runs 365 days (`src/farmbench/runner/lifecycle-drivers.ts:843-845`; `src/farmbench/runner/scenario-library.ts:176-181`), and `heat_dome_response` doubles shock frequency (`lifecycle-drivers.ts:846-851`).
- **A committed test pins the outage-pauses-automation intent** (`tests/unit/engine/enh-power-continuity.test.ts:127`), not run here.

## What is broken or missing

1. **The persona lens is a power-availability proxy, not an outage-continuity comparison.** `powerLens('storm-outage-automation-farmer', 'power availabilityFactor', 1, 0.4, ['grid-up', 'outage'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1020-1026`); `powerLens` (`:609-646`) sets `availabilityFactor`, adds one automation asset and rewrites one electricity lot (80,000 vs 10,000 c). It never runs an outage, never skips a rule and never burns fuel. SOA-01.
2. **The scored power signal is a terminal snapshot.** `powerContinuityCents = -automationCapital * (1 - availability)` and `uptimeConditionAdjustment = (powerAvailable ? 1 : 0) * mean asset condition` are evaluated on the final state only (`src/farmbench/engine/scoring.ts:718-722,1225-1236`). Two runs with identical outage histories but different final-tick power score differently, and a whole-year outage hidden by a final restore is invisible. SOA-02.
3. **No committed artifact measures outage continuity.** The compound-disaster scenario has no published result with outage nights, skipped rules, litres burned or NAV attribution; `docs/reference/scripted-year-baseline.json` is a crop-and-layer script.
4. **The generator's own economics are not weighed.** Capital (`GENERATOR_REGISTRATION_KW` 20 / fuel 100 L), annual maintenance (`chargeAutomationAnnualMaintenance`, `automation.ts:510`) and the fuel cost of carrying load are all real, but nothing compares "carry load with fuel" against "let rules skip" for a season.

## Verdict

Unmeasured. The outage loop is functional and consequential in source, but the profit question is answered by a static availability proxy and a terminal snapshot, not by a fixed-seed 365-day comparison.

## Fixes

- Replace the persona lens with an outage-driven transform (set `gridUp: false`, `outageDaysRemaining: 5`, generator fuel low) on a state with automation assets, and price the skipped work and the fuel.
- Persist a per-year continuity ledger (outage nights, generator nights carried, litres, rules skipped by reason) and derive the scored adjustment from `1 - outageNights / 365` instead of the instantaneous flag.
- Publish a compound-disaster reference artifact with the continuity ledger and NAV attribution.
