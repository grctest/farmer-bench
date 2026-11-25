# Stage 4 — PPE (labour-compliance farmer)

## Stage verdict

**Partially functional.** `buy_ppe` validates ids/integer quantities, caps lines, posts real cash and feeds both worker and owner injury rolls; quantity has no effect beyond presence and stock is absent from the safety status.

## Scope

`buy_ppe` with `ppeId`/`ppe_id` and integer `quantity` for respirator, gloves, goggles, hearing; stock caps, cash posting, hazard-factor composition, and measurable worker/owner injury-roll changes.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `buy_ppe`, compliance domain, M/A/E in `src/farmbench/tools/registry/compliance.ts#complianceToolEntries:835` | source-verified |
| Provider schema / aliases | `ppeId`/`ppe_id`, `quantity` default 1 via `numberArg` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `compliance.ts:841-856` delegates to `src/farmbench/engine/labour-compliance.ts#buyPPE` | source-verified |
| Engine mutation | `MAX_PPE_LINES`, safe-integer quantity ≥1, cash guard, `equipment`/`cash` posting, stock line upsert | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts:133,319,717-723` applies `ppeHazardFactor` to worker injury rate and owner exposure | source-verified |
| Persisted state / invariants | `PPEStock` array; `assertStateInvariants` | source-verified |
| Observation | `get_labour_compliance_status` returns PPE stock and factor; `get_safety_status` does not | source-verified |
| Ledger / NAV / scoring | Balanced posting; `scoreFarmRun` reads cash | source-verified |

## Positive path

Buying one respirator sets `ppeHazardFactor` to 0.5, halving the worker injury rate in `rollInjury` and scaling the owner exposure hazard in the Night labour pass.

## Negative / guard path

Unknown id or quantity <1 → `VALIDATION_ERROR`; cap → `RECORD_CAP_EXCEEDED`; cash shortfall → `INSUFFICIENT_FUNDS`. Buying 100 respirators gives the same factor as buying one because `ppeHazardFactor` takes `Math.min` of profile factors with a simple `quantity > 0` check.

## Citations

`src/farmbench/tools/registry/compliance.ts#complianceToolEntries`, `src/farmbench/engine/labour-compliance.ts#buyPPE`, `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor`, `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES`, `src/farmbench/engine/labor-system.ts#rollInjury`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/owner-exposure.ts#ownerExposureHazard`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- LC-83-1 — Medium — quantity has no effect beyond presence; either model consumption/depletion or document that one unit covers the farm and cap the useful quantity.
