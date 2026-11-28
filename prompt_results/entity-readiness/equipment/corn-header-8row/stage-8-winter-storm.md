# Stage 8 — Winter, cold and storm exposure

**Entity:** `corn_header_8row` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `lay_up_machine`, `protect_assets`, `repair_structure` | source-verified |
| Handler / Night | `machinery-system.ts#applyMachineLayUp:1584+`, cold pass `:1688`; `events.ts:623` | source-verified |
| Engine mutation | `infrastructure-assets.ts#applyStructureWeatherDamage:751`, `#protectAssetsFromFlood:1070` (`registry/infrastructure.ts:802`); machine storm damage `:870+` | source-verified |
| Lay-up cover check | `machinery-system.ts#layUpCoverActive:1548` used `:1717` (cold checks shed condition) | source-verified |
| Observation / ledger | `observe-alerts.ts`; `ledger.ts#postLedgerEntry:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Stored header takes storm damage when uncovered | `infrastructure-assets.ts:870+` | source-verified | Effective | PASS |
| Cold exposure harms uncovered header | `machinery-system.ts:1688+` | source-verified | Effective | PASS |
| Flood protection reachable | `infrastructure-assets.ts:1070`; `registry/infrastructure.ts:802` | source-verified | Executed | PASS |
| Covered lay-up preserves condition | `layUpCoverActive:1717` | source-verified | Effective | PASS |
| Storm observable + recoverable | `observe-alerts.ts`; repair tool | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
