# Stage 8 — Winter, cold and storm exposure

**Entity:** `grain_header_20ft` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence is **source-verified**.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `lay_up_machine`, `protect_assets`, `repair_structure` (`tools/registry/machinery-logistics.ts`, `registry/infrastructure.ts`) | source-verified |
| Handler / Night caller | `machinery-system.ts#applyMachineLayUp` (`:1584+`), cold pass `:1688`; `events.ts:623` applies structure weather damage | source-verified |
| Engine mutation | `infrastructure-assets.ts#applyStructureWeatherDamage:751`, `#protectAssetsFromFlood:1070` (`registry/infrastructure.ts:802`); machine storm damage `infrastructure-assets.ts:870+`; cold damage `machinery-system.ts:1688+` | source-verified |
| Lay-up cover check | `machinery-system.ts#layUpCoverActive:1548` used at `:1717` (cold path checks shed condition) | source-verified |
| Observation | storm/flood events and deadlines in `observe-alerts.ts`; `observe.ts#buildObservation:2377` | source-verified |
| Invariant / ledger | `assertStateInvariants` (`tick.ts:103`); repair/damage ledger via `postLedgerEntry` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Stored header takes storm damage when uncovered | `infrastructure-assets.ts:870+` | source-verified | Effective | PASS |
| Cold exposure harms uncovered header | `machinery-system.ts:1688+` | source-verified | Effective | PASS |
| Flood protection reachable | `infrastructure-assets.ts:1070`; `registry/infrastructure.ts:802` | source-verified | Executed | PASS |
| Covered winter lay-up preserves condition | `layUpCoverActive` at `machinery-system.ts:1717` | source-verified | Effective | PASS |
| Storm observable + recoverable (cover/move/repair) | `observe-alerts.ts`; repair tool | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** none for this header. (For the sister barn/shed audit the storm path still spares any `laidUp` stamp without re-checking the shed — see that entity's BS-01.)

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
