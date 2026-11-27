# Verification record — `hauling` audit

## Frame
Seed `farmbench` (declared, no runtime evidence), ruleset `standard`, catalog opening, 365-day horizon. No seed profitability claim.

## Done
Direct reads: `engine/contractor-capacity.ts`, `engine/commercial-helpers.ts`, `tools/registry/machinery.ts` (contractor sections), `engine/coop-system.ts` (470-1200), `engine/crop-haul.ts` (139-227), `engine/ledger.ts`, `engine/scoring.ts`, `engine/reputation.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `tools/registry.ts`, `runner/dispatcher.ts`, `tools/registry/logistics.ts` (receiving gates), `engine/elevator.ts` (moisture gates). Caller search for `bookContractor`, `applyHaulWorkOrder`, `hire_contractor`. Extracts of `lat.md/machinery-labor.md`, `lat.md/crop-operations.md#Hauling and storage`, `lat.md/tool-catalog.md`.

## Not done
No dispatcher invocation, no `bun test`, no check chain, no live provider, no writes outside this folder. No runtime claim that grain moved — the movement is source-derived from `applyHaulWorkOrder`'s code.

## Cross-checks
| Claim | Method | Result |
|---|---|---|
| Constants 700/31/3/60/2.5× | source read | source-verified |
| Booked recorded-only no-op | coop-system read | source-verified |
| Immediate grain movement | handler + crop-haul read | source-verified → HL-02 |
| 8-week publish count | line read | 9 found → HL-01 |
| Below-quote guard | branch comparison | future-only → HL-03 |

**Verdict:** Partially functional. Technical support present with a material immediate-path divergence; economics not probed. All claims source-verified or historical; no runtime-probed claim.
