# Verification record — `baling` audit

## Frame
Seed `farmbench` (declared, no runtime evidence), ruleset `standard`, catalog opening, 365-day horizon. No seed profitability claim.

## Done
Direct reads: `engine/contractor-capacity.ts`, `engine/commercial-helpers.ts`, `tools/registry/machinery.ts` (contractor sections), `engine/coop-system.ts` (470-1200), `engine/forage.ts` (651-695, 937-943, 948-1037), `engine/ledger.ts`, `engine/scoring.ts`, `engine/reputation.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `tools/registry.ts`, `runner/dispatcher.ts`. Caller search for `applyForageWorkOrderCompletion`, `baleForage`, `hire_contractor`. Extracts of `lat.md/machinery-labor.md`, `lat.md/crops.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`.

## Not done
No dispatcher invocation, no `bun test`, no check chain, no live provider, no writes outside this folder. No runtime claim that a lot was created — branch behaviour is source-derived.

## Cross-checks
| Claim | Method | Result |
|---|---|---|
| Constants 1400/24/3/30/2.5× | source read | source-verified |
| Booked recorded-only no-op | coop-system read | source-verified |
| Immediate lot creation | handler + forage read | source-verified → BA-02 |
| Quality/moisture gates | `baleForage` read | source-verified |
| 8-week count | line read | 9 → BA-01 |

**Verdict:** Partially functional. Technical support present with a material immediate-path divergence; economics not probed. All claims source-verified or historical; no runtime-probed claim.
