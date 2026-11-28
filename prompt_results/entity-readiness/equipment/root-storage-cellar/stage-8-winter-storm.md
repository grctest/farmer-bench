# Stage 8 — Winter, cold and storm exposure

**Entity:** `ROOT-STORAGE-n` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `protect_assets`, `configure_root_store`, `repair_structure` | source-verified |
| Handler / Night | `events.ts:623` structure damage; `crop-quality.ts:1005` Night root decay | source-verified |
| Engine mutation | `infrastructure-assets.ts#applyStructureWeatherDamage:751`, `#protectAssetsFromFlood:1070`; weather-driven freeze via `drying.ts:91,642` and `grazing.ts`/`livestock-reserves.ts#waterFreezeFraction:100` | source-verified |
| Observation / ledger | `observe-alerts.ts`; `observe.ts:2377`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Storm reduces condition and raises stormDamagePct | `infrastructure-assets.ts:751,822` | source-verified | Effective | PASS |
| Flood protection reachable | `infrastructure-assets.ts:1070`; `registry/infrastructure.ts:802` | source-verified | Executed | PASS |
| Frost raises tuber loss via quality decay | `crop-quality.ts:1005`; weather cold inputs | source-verified | Effective | PASS |
| Sugar-beet clamp frost protection timed action | `configure_root_store` + lot-day arithmetic | source-verified | Effective | PARTIAL (RC-03) |
| Event observable + recoverable | `observe-alerts.ts`; repair/protect | source-verified | Observable | PASS |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable/Settled/Repeatable PASS.

**Findings:** RC-03 (carries).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
