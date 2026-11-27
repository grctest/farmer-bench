# Stage 7 — Profit and repeatability (farm-security farmer)

## Stage verdict

**Not verifiable.** Repeated patrol/alarm cycles and repeated installations are mechanically possible, but no protected-versus-unprotected fixed-seed comparison was run and theft bands are far below control costs.

## Scope

Compare protected and unprotected fixed-seed seasons, complete repeated patrol/alarm cycles, and verify avoided losses exceed control/response costs before claiming economic viability.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | All five tools M/A/E or `*`; repeatable | source-verified |
| Provider schema / aliases | As stages 1–4 | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` | source-verified |
| Engine mutation | Controls/patrols/alarms persist; cameras wear nightly in `src/farmbench/engine/automation.ts` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/transfers-night.ts#theftNight` once per seeded theft night | source-verified |
| Persisted state / invariants | `assertSecurityState` and `assertStateInvariants` across ticks/year boundary | source-verified |
| Observation | Status and alarm alerts; no economics view | source-verified |
| Ledger / NAV / scoring | Control/patrol/investigation costs post to `repairs`; theft loss to `losses`; no security-specific NAV bucket; published baseline seed 1 unprofitable | source-verified / committed-artifact (baseline only) |

## Positive path

An agent can install multiple controls, patrol repeatedly and investigate every alarm; each posts real costs and each protection term lowers realized loss on the seeded theft night.

## Negative / guard path

Theft bands are 2,500/10,000/25,000 c while lighting alone costs 180,000 c, alarm 260,000 c, lock 45,000 c and GPS 120,000 c (plus camera capital and 1,200 c patrols). Without an executed paired run, avoided loss cannot be shown to repay spend.

## Citations

`src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `src/farmbench/engine/farm-security.ts#PATROL_COST_CENTS`, `src/farmbench/engine/finance/transfers-night.ts#theftNight`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `docs/reference/scripted-year-baseline.json`.

## Evidence labels

Code claims source-verified; the published baseline is a committed-artifact and not evidence for this persona. No runtime probe was run.

## Stage findings

- FS-79-4 — Medium — no paired fixed-seed hardened/control comparison and no security payoff bucket; add one with a profitable-seed check rather than inventing loss constants.
