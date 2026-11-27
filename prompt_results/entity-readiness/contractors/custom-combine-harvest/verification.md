# Verification record — `combine_harvest` audit

## Frame
Seed `farmbench` (declared, no runtime evidence), ruleset `standard`, catalog opening, 365-day horizon (week 30 inside the run). No seed profitability claim.

## Done
Direct reads: `engine/contractor-capacity.ts` (full), `engine/commercial-helpers.ts` (full), `tools/registry/machinery.ts` (full contractor sections 405-581, 687-860, 1967-3119), `engine/coop-system.ts` (470-1200), `engine/labor-system.ts` (650-710), `engine/crop-completion.ts` (2633-2740), `engine/crop-operations.ts` (532-776, 965-1003), `engine/crop-haul.ts` (139-227), `engine/forage.ts` (948-1037), `engine/ledger.ts` (141-210), `engine/scoring.ts` (968-1042), `engine/reputation.ts` (199-239), `engine/state/invariants.ts` (104-163), `engine/observe.ts` (2420-2460), `engine/observe-alerts.ts` (1605-1699), `tools/registry.ts` (275-314, 578-644, 700-839), `runner/dispatcher.ts` (1005-1029), `engine/tile-drainage.ts` (60-169). Caller searches for `bookContractor`, `hire_contractor`, `settleDueContractorBookings`, `externalLaborAllowed`. Targeted extracts of `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`.

## Not done
No dispatcher invocation, no `bun test`, no check chain, no live provider, no writes outside this folder.

## Cross-checks
| Claim | Method | Result |
|---|---|---|
| Constants 3500/30/3/24/2.5× | source read | source-verified |
| Mature gate in immediate + Night paths | source read | source-verified |
| One balanced posting per hire | ledger + handler read | source-verified |
| +2/−3 applied once | handler + coop-system read | source-verified |
| 8-week publish count | line read | 9 found → CH-01 |
| Catalogless harvest | branch read | charge without effect → CH-02 |

**Verdict:** Partially functional. Technical support present; economics not probed. Every claim is source-verified or historical; no runtime-probed claim.
