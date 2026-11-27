# Verification record — `trucking` audit

## Frame
Seed `farmbench` (declared, no runtime evidence), ruleset `standard`, catalog opening, 365-day horizon. No seed profitability claim.

## Done
Direct reads: `engine/contractor-capacity.ts`, `engine/commercial-helpers.ts`, `tools/registry/machinery.ts` (contractor sections), `engine/coop-system.ts` (470-1200), `engine/crop-haul.ts` (139-227), `engine/ledger.ts`, `engine/scoring.ts`, `engine/reputation.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `tools/registry.ts`, `runner/dispatcher.ts`, `tools/registry/logistics.ts` (receiving gates), `engine/elevator.ts`. Caller search for `applyHaulWorkOrder`, `hire_contractor`, `bookContractor`. Extracts of `lat.md/machinery-labor.md` (CDL/axle via `CALIBRATED_MACHINERY`), `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`.

## Not done
No dispatcher invocation, no `bun test`, no check chain, no live provider, no writes outside this folder. No runtime claim that grain moved — source-derived from `applyHaulWorkOrder`.

## Cross-checks
| Claim | Method | Result |
|---|---|---|
| Constants 900/31/3/50/2.5× | source read | source-verified |
| Booked recorded-only no-op | coop-system read | source-verified |
| Immediate grain movement | handler + crop-haul read | source-verified → TR-02 |
| CDL/axle enforcement in hire branch | search | absent → stage 6 note |
| 8-week count | line read | 9 → TR-01 |

**Verdict:** Partially functional. Technical support present with material immediate-path divergence; economics not probed. All claims source-verified or historical; no runtime-probed claim.
