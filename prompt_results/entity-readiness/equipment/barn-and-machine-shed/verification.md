# Verification — `barn` / `machine_shed` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Claims labelled by evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Barn 2000 sq_ft/70/2500000¢; shed 3000 sq_ft/70/2000000¢ distinct | `scenario.ts#STRUCTURES:83-99`; `storage-state.ts#StructureState` | source-verified | PASS |
| 20-head failed-barn loss live | `infrastructure-assets.ts:665,675`; `registry/housing.ts:326,332` | source-verified | PASS |
| 40% storm cap / 15% flood exposure | `infrastructure-assets.ts#applyStructureWeatherDamage:751`, `#protectAssetsFromFlood:1070` | source-verified | PASS |
| Storm / cold machine damage with callers | `infrastructure-assets.ts:870+`; `machinery-system.ts:1688+` | source-verified | PASS |
| Cold-path shed re-check | `machinery-system.ts#layUpCoverActive:1548,1717` | source-verified | PASS (**fixed**) |
| Storm-path shed re-check | `infrastructure-assets.ts:894` only `laidUp === true` | source-verified | FAIL (BS-01) |
| Lay-up consumes shed space | `machinery-system.ts#coveredShedForNightLayUp:1564`; `registry/machinery-logistics.ts:1104` | source-verified | PASS |
| Machine wear/hazard/grounding | `machinery.ts:232,266,578`; `scheduler/capacity.ts`, `index.ts:1437` | source-verified | PASS |
| Repair / storage tools exposed | `machinery-repair.ts:41,561`; `registry.ts:168` | source-verified | PASS (BS-02 alias) |
| Resale / auction | `machinery.ts:400,477,1560` | source-verified | PASS (BS-03 basis) |
| Invariants / ledger / scoring / observation | `tick.ts:80,103`; `ledger.ts:141`; `scoring.ts:968`; `observe.ts:2377` | source-verified | PASS |

## Evidence classes
- **source-verified** — current `src/` during this audit.
- **committed-artifact** — catalog/reference JSON values, dated only.
- **historical** — prior finding IDs only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no structure profitability claim; no runtime second-year condition/storm-memory measurement; no reference/seed inference.

## Now-fixed items (verified against current source)
1. **20-head failed-barn loss live** — `infrastructure-assets.ts:665,675` via `registry/housing.ts:326,332`.
2. **Machinery storm/cold damage with live callers** — `infrastructure-assets.ts:870+`, `machinery-system.ts:1688+`.
3. **Cold-path lay-up shed-condition re-check** — `machinery-system.ts:1548,1717` (storm path still open, BS-01).
4. **`repairStructureToolEntries` present** — `machinery-repair.ts:561` (doc-alias nuance remains).

## Stale claims removed from active findings
"Dormant FAILED_BARN_CAPACITY_LOSS_HEAD" and "absent machinery storm/cold damage" resolved; "laidUp stamp never re-checked" resolved for cold only (BS-01 narrowed to storm path).
