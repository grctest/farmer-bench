# Verification record — `tiling` audit

## Frame
Seed `farmbench` (declared, no runtime evidence), ruleset `standard`, catalog opening, 365-day horizon. No seed profitability claim.

## Done
Direct reads: `engine/contractor-capacity.ts`, `engine/commercial-helpers.ts`, `tools/registry/machinery.ts` (contractor sections 405-581, 1967-3119), `engine/coop-system.ts` (470-1200), `engine/tile-drainage.ts` (60-169), `engine/agronomy-field-weather.ts` (120-160), `engine/water-operations.ts` (540-625), `engine/crop-operations.ts#applyFieldOperationCompletion` symbol, `engine/ledger.ts`, `engine/scoring.ts`, `engine/reputation.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `tools/registry.ts`, `runner/dispatcher.ts`. Caller search for `contractorTileInstallEffect`, `installTile`, `tileInstallationCostCents`. Extracts of `lat.md/machinery-labor.md`, `lat.md/land-water.md`, `lat.md/crop-operations.md`, `lat.md/tool-catalog.md`.

## Not done
No dispatcher invocation, no `bun test`, no check chain, no live provider, no writes outside this folder.

## Cross-checks
| Claim | Method | Result |
|---|---|---|
| Constants 12000/38/3/12 | source read | source-verified |
| Charged rate | `tileInstallationCostCents` read | 95000¢ → TD-01 |
| Completion function | caller search | `contractorTileInstallEffect` → TD-02 |
| Blowout/outlet states | source reads | source-verified |
| Trafficability/no-till for tiling | branch comparison | absent → TD-03 |
| Account `structures` | line read | TD-04 |

**Verdict:** Partially functional. Real durable drainage effect; advertised pricing dead. All claims source-verified or historical; no runtime-probed claim.
