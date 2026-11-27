# Verification record — `spraying` audit

## Frame
Seed `farmbench` (declared, no runtime evidence), ruleset `standard`, catalog opening, 365-day horizon. No seed profitability claim.

## Done
Direct reads: `engine/contractor-capacity.ts` (full), `engine/commercial-helpers.ts` (full), `tools/registry/machinery.ts` (contractor sections 405-581, 1967-3119), `engine/coop-system.ts` (470-1200), `engine/crop-operations.ts` (532-776, 965-1003), `tools/registry-work-orders.ts` (1590-1724), `engine/application-constraints.ts` (symbol locations via search), `engine/ledger.ts`, `engine/scoring.ts`, `engine/reputation.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `tools/registry.ts`, `runner/dispatcher.ts`. Caller searches for `bookContractor`, `hire_contractor`, `applySprayWorkOrder`, `settleDueContractorBookings`. Targeted extracts of `lat.md/machinery-labor.md`, `lat.md/compliance-trade.md#Application label checks`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.

## Not done
No dispatcher invocation, no `bun test`, no check chain, no live provider, no writes outside this folder. No claim that a LABEL_VIOLATION actually fired at runtime — only that the gate is absent on the code path.

## Cross-checks
| Claim | Method | Result |
|---|---|---|
| Constants 900/16/3/40/2.5× | source read | source-verified |
| Immediate spray path | handler + core read | ungated → SP-01 |
| Booked spray binding | coop-system read | source-verified |
| 8-week publish count | line read | 9 found → SP-02 |
| Below-quote guard | branch comparison | future-only → SP-03 |

**Verdict:** Partially functional. Technical support present but compliance gate bypassed on the immediate path; economics not probed. All evidence source-verified or historical; no runtime-probed claim.
