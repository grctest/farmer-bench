# Stage 2 — Market timing — seasonal-hiring farmer

## Stage verdict

Partially functional.

## Scope

`hire_worker` (`action=hire`, M/A/E) must expose role, candidate `index`, `seasonPhase`/`season_phase`, skill, wage, shift, reliability, certifications and comp aliases; trace seeded pool selection, surge pricing, hiring-cost ledger posting, headcount/duplicate-ID guards and whether omitting skill/reliability binds the selected candidate.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `hire_worker` in `laborToolEntries` `registry/labor.ts:79`, M/A/E, `available: externalLaborAllowed` | Exposed | source-verified |
| Provider schema / fallback / aliases | `season_phase`, `head_count`, skill/reliability/cert aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`, state availability | Enforced | source-verified |
| Handler | `registry/labor.ts:106-136` derives seasonPhase from args; `hireMarketCandidate` `:134` | Real handler | source-verified |
| Engine mutation | `hiringCostCents` (`labour-management.ts:633`) posted; surge via `hireSurgeMultiplier` `:570` | Mutates cash | source-verified |
| Scheduler / Night caller | Night labour pass settles pay | Runs | source-verified |
| Persisted state / invariants | unique worker ids, `assertStateInvariants` | Guarded | source-verified |
| Observation | market readout with `isPeak` | Observable | source-verified |
| Ledger / NAV / scoring | hiring cost ledger post once | Settled | source-verified |

## Positive path

A seeded pool is selected by `(marketSeed, seasonPhase, weekIndex, index)` and `hireSurgeMultiplier(seasonPhase)` prices peak demand; `hiringCostCents(seasonPhase, reliabilityScore)` plus urgency premium posts once, and unique worker ids are guarded.

## Negative / guard path

`seasonPhase` is read only from `stringArg(input, 'seasonPhase') || stringArg(input, 'season_phase') || 'normal'` (`:106-110`, `:507-511`); no calendar derivation from `state.clock.day` exists (no `marketPhaseForDay` symbol). A caller can hire at an arbitrary phase to dodge surge pricing, so market timing is caller-controlled rather than world-driven.

## Exact citations

- `src/farmbench/tools/registry/labor.ts` (`:79`, `:106`, `:253`, `:264`)
- `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier` (`:570`)
- `src/farmbench/engine/labour-management.ts#hiringCostCents` (`:633`)
- `src/farmbench/engine/labour-management.ts#hireMarketCandidate` (`:673`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| SH-01 | High | `seasonPhase` is caller-supplied; no calendar-derived peak phase, so surge can be dodged. |
