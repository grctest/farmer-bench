# Stage 7 — Wear, service and breakdown (Potato planter (4-row))

Verdict: **Partially functional (source-only)**. Runtime behaviour is **not re-probed**; this document records the code path that would execute, not an observed dispatcher run.

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

## Complete trace

- **Public tool / exact schema:** `get_machinery_status` (wear/hazard readouts) — schema condition, engineHours, hoursUntilService, breakdown alert
- **Registration & availability predicate:** provider-visible status tool
- **Handler:** `engine/machinery.ts#applyMachineWear` (`:232`), `#breakdownHazard` (`:266`)
- **Engine mutation:** `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` persists condition/hours
- **Scheduler / Night caller:** Night `createMachinerySystem` rolls breakdown with combined cap 0.6 and posts alert
- **Persisted state & invariants:** `machine.condition`, `machine.engineHours`, `lastServiceEngineHours`
- **Observation / alert:** `breakdownHazard`/alert disclosed on live tick
- **Ledger / NAV settlement:** `runScheduledMaintenance` debits 2% of machine value + 12,000¢
- **Exact source symbols:** `machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineHoursUntilService`, `machinery-system.ts#runScheduledMaintenance`
- **Entity-specific reality at this stage:** No entity-specific deviation re-verified at this stage; the shared machinery loop applies.

## Evidence matrix

| Gate | Current-source determination | Evidence class |
|---|---|---|
| Exposed | exactly one registry entry, provider-visible, correct phase/domain | source-verified |
| Reachable | prerequisites, cash/capacity and enabling tools are state-derived | source-verified |
| Executed | code path traced through handler → engine → scheduler | source-verified (runtime not re-probed) |
| Effective | intended crop/economic/risk variable is mutated from persisted truth | source-verified |
| Observable & recoverable | status/observation discloses state and next enabling tool; refusals non-destructive | source-verified |
| Settled & durable | ledger/NAV post once; invariants hold post-invoke and across ticks | source-verified |
| Repeatable & economical | second-cycle persistence is structural; no single seed proves profitability | source-derived / not re-probed |

## Findings open at this stage

No open finding is attributed to this stage on this re-run.

## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
