# Stage 8 — Winter, cold and storm exposure

**Entity:** `grain_bin_hopper` / `grain_bin` / `silo` · **Verdict: Mostly functional** (GB-02)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `aerate_grain`, `protect_assets`, `repair_structure` | source-verified |
| Handler / Night | `market-system.ts:411` (silo heating Night debit); `events.ts:623` (structure damage) | source-verified |
| Engine mutation | `storage-logistics.ts#siloHeatingRisk:603`; `infrastructure-assets.ts#applyStructureWeatherDamage:751`, `#protectAssetsFromFlood:1070` (`registry/infrastructure.ts:802`) | source-verified |
| Observation | `observe-views.ts:434,491`; `observe-alerts.ts`; `observe.ts:2377` | source-verified |
| Ledger / invariant | `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Silo heating evaluated at Night from persisted moisture/temp/duration | `market-system.ts:411` | source-verified | Effective | PASS |
| Storm reduces condition and raises stormDamagePct | `infrastructure-assets.ts:751,822` | source-verified | Effective | PASS |
| Flood protection reachable | `infrastructure-assets.ts:1070`; `registry/infrastructure.ts:802` | source-verified | Executed | PASS |
| Cold snap changes aeration equilibrium | `drying.ts:642` | source-verified | Effective | PASS |
| Heating notice from persisted lot temp | `siloHeatingRiskLots(inventory, 25)` | source-verified | Observable | FAIL (GB-02) |

**Gates:** Exposed/Reachable/Executed/Effective PASS · Observable PARTIAL · Settled PASS · Repeatable PARTIAL.

**Findings:** GB-02 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
