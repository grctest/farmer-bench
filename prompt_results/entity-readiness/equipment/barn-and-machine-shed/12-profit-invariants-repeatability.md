# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days (year 1 → year 2) · evidence class: **source-verified** for static structure; **runtime-probed: none**.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| `runTick` runs all systems and invariant hub each tick | `src/farmbench/engine/tick.ts#runTick` (83–120) | source-verified | pass |
| `assertStateInvariants` runs on post-invoke dispatcher state | `src/farmbench/runner/dispatcher.ts` 1618–1625 | source-verified | pass |
| `postLedgerEntry` posts balanced once-keyed entries | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry` | source-verified | pass |
| `scoreFarmRun` counts structures and their clearances | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `structureNavBasisCents`, `structureWriteDownCents` | source-verified | pass |
| Condition, storm memory and lay-up survive a tick/year boundary | persisted in `state.structures`, `machine.layUpThroughYearIndex = year+1`; `applyMachineOdometer`/lay-up passes run every phase/year | source-verified | pass (static) |
| Guard paths fail safely (overstock, storm, flood, broken structure) | codes from stages 3/5/7/11 | source-verified | pass (static) |
| Second year is repeatable and economical | would require a fixed-seed 365-day × 2 run | not probed | not verifiable |
| Structure profitability (not generic reference profitability) | no runtime evidence produced | not probed | not verifiable |

## Complete end-to-end trace

- **Public tool / action and schema.** The season loop is driven by `end_phase`/`end_day`/`reflect` (`clockToolEntries`) plus all structure tools; schemas are the generated provider schemas described in prior stages.
- **Registration and availability predicate.** `runTick` uses `CANONICAL_SYSTEM_ORDER` (`tick.ts` 26–43) and requires an exact system set when `expected` is supplied; `availableToolsForState` drives the public surface per phase.
- **Handler.** The dispatcher validates/normalizes arguments (`runner/tool-validation.ts#validateToolArgs`, `#normalizeToolArgKeys`), invokes the tool, then checks invariants and catalog detachment before committing (`dispatcher.ts` 1361–1362, 1618–1625).
- **Engine mutation.** Phase ticks advance the clock then run climate, events, scheduler, livestock, machinery, finance, scoring and observation; storm/flood damage and lay-up/cold passes are inside these systems.
- **Scheduler / Night caller.** `events` and `machinery` systems own damage and lay-up; `scheduler` binds work orders; `finance` and `scoring` settle and value.
- **Persisted state and invariants.** `assertSummaryInvariants` runs every tick; the full `assertStateInvariants` hub runs by default and post-invoke; snapshots/persistence are outside this audit's runtime scope.
- **Observation / alert.** `buildObservation` publishes the state through `applyObservability`; structure status, notices and deadlines are surfaced each round.
- **Ledger / NAV settlement.** All cash moves post through the single journal; NAV reads balances and asset bases from state, not caller labels.
- **Evidence class.** All static claims are **source-verified**. **No runtime-probed evidence exists** for a full season, so neither technical repeatability nor economic viability is established.

## Reconciliation (source arithmetic only, not a run)

- Opening barn resale 2,500,000¢ at condition 70 implies a full-condition basis ≈3,571,428¢; the shed's 2,000,000¢ at 70 implies ≈2,857,143¢. A condition-scaled sale returns the opening resale gross, net of 3% commission and 15,000c transport.
- One storm event can remove up to 40 condition points; two can take a 70-condition structure to ≤20 (failure threshold), at which point shed cover and barn capacity gates change. Flood adds up to 15 base points on a flood night with an open incident.
- Repair cost is `round(basis * gainApplied / 100)` from the stable basis; lay-up is 8,500c per machine per year; sandbagging is 25,000c when no flood is active.
- These are arithmetic facts about published constants. They do **not** prove that a particular seed yields a profitable housing/lay-up year, that the events fire within the horizon, or that a second year is viable.

## What would be required to upgrade this verdict

An explicitly authorized fixed-seed dispatcher probe: run seed `barn-shed-audit-2026` under `realism_v1` for two 365-day years, exercise `build_structure`/`lay_up_machine`/`protect_flood_assets`/`repair_structure`/`sell_structure`, and record `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants` outcomes at both year boundaries. This audit did not perform it.
