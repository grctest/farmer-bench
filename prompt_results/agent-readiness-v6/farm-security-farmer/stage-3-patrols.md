# Stage 3 — Patrols (farm-security farmer)

## Stage verdict

**Partially functional.** Patrols post a real labour cost and refresh the seven-day clock, but the clock is farm-wide even though a `siteId` is required.

## Scope

`run_security_patrol` with `siteId`; paid labour/cash posting, seven-day clock, site scope versus farm-wide state, repeat calls and observable decay.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `run_security_patrol`, operations domain, M/A/E in `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries:51` | source-verified |
| Provider schema / aliases | `siteId`/`site_id` via `stringArgAny` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `registry/farm-security.ts:57-63` delegates to `src/farmbench/engine/farm-security.ts#runSecurityPatrol` | source-verified |
| Engine mutation | Validates site, checks cash ≥ `PATROL_COST_CENTS` (1,200 c), posts `repairs`/`cash`, writes farm-level `lastPatrolYearIndex`/`lastPatrolDay` | source-verified |
| Scheduler / Night caller | `theftDeterrenceFactor` reads the farm-level patrol stamp at Night | source-verified |
| Persisted state / invariants | `SecurityState.lastPatrolYearIndex`/`lastPatrolDay` | source-verified |
| Observation | Status returns raw stamps but no `patrolDaysRemaining` | source-verified |
| Ledger / NAV / scoring | Balanced posting through `postLedgerEntry` | source-verified |

## Positive path

A patrol at any valid site charges 1,200 c and stamps the clock; the next seven nights multiply deterrence by 0.9. Repeated patrols refresh the same farm-wide stamp and each posts its own cost.

## Negative / guard path

Unknown site → `UNKNOWN_SITE`; cash shortfall → `INSUFFICIENT_FUNDS`; after day 7 the 0.9 factor silently drops. `siteId` is validated but not recorded on the stamp, so patrol exposure cannot be attributed to a site.

## Citations

`src/farmbench/engine/farm-security.ts#runSecurityPatrol`, `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`, `src/farmbench/engine/farm-security.ts#PATROL_COST_CENTS`, `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- FS-79-1 — Medium — patrol (and control) protection is farm-wide; either add `siteId` to the stamp and `theftDeterrenceFactor(state, siteId?)` with per-site exposure in `theftNight`, or document whole-farm semantics in tool text and status.
