# Stage 8 — Winter, cold and storm exposure

**Entity:** `barn` / `machine_shed` · **Verdict: Mostly functional** (BS-01)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `protect_assets`, `lay_up_machine`, `repair_structure` | source-verified |
| Handler / Night | `events.ts:623`; `infrastructure-assets.ts#applyStructureWeatherDamage:751`, `#protectAssetsFromFlood:1070`; `machinery-system.ts:1688` | source-verified |
| Storm damage | `infrastructure-assets.ts#applyMachineStormDamage:870-905` (`:894` spares any `laidUp`) | source-verified |
| Cold damage | `machinery-system.ts#applyMachineColdExposure:1688` via `#layUpCoverActive:1548,1717` (shed condition checked) | source-verified |
| Observation / ledger | `observe-alerts.ts`; `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Storm raises stormDamagePct to 40% cap | `infrastructure-assets.ts:751+` | source-verified | Effective | PASS |
| Flood applies 15% exposure | `infrastructure-assets.ts:1070`; `registry/infrastructure.ts:802` | source-verified | Effective | PASS |
| Covered winter lay-up reduces machine loss (cold) | `layUpCoverActive:1717` | source-verified | Effective | PASS (**fixed**) |
| Covered lay-up survives a storm after shed failure | `infrastructure-assets.ts:894` ignores shed | source-verified | Effective | FAIL (BS-01) |
| Event observable + recoverable | `observe-alerts.ts`; repair/protect | source-verified | Observable | PARTIAL |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable PARTIAL · Settled/Repeatable PASS.

**Findings:** BS-01 (Medium, narrowed to storm path).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
