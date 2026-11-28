# Verification — `corn_header_8row` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Every claim is labelled by evidence class; source arithmetic cannot prove runtime success.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Unique 6.1 m combine header, four crops, three prices | `catalog/equipment.ts#parseEquipmentCatalog:177`; `equipment.json:802-827` | source-verified + committed-artifact | PASS |
| Combine-only mount, scope, switch hour | `machinery.ts:701,797,636,777` | source-verified | PASS |
| `corn_early` literal; no alias widening | `machinery.ts:797-802`; `equipment.json:820` | source-verified | PASS (CH-06 doc gap) |
| 18% soybean mismatch priced | `harvest.ts:347-360`, `HEADER_MISMATCH_LOSS_PCT=18`, dock 5% (`:333`); `registry-work-order-harvest.ts` | source-verified | PASS |
| Wear/hazard/grounding/fuel/repair-time live | `machinery.ts:232,266,578,1280,824`; callers in `machinery-system.ts`, `shop.ts:262` | source-verified | PASS |
| Condition-driven resale + auction | `machinery.ts:400,477,1560`; `registry/machinery-auction.ts:186` | source-verified | PASS (CH-04 cash basis) |
| Loss debited to lot | `harvest.ts:248`; `machinery-system.ts:1205` | source-verified | PASS |
| Bin/moisture gates | `storage-logistics.ts:371,405`; `drying.ts:1000` | source-verified | PASS |
| Storm/cold/flood | `infrastructure-assets.ts:751,870,1070`; `machinery-system.ts:1688` | source-verified | PASS |
| Persistence / invariants | `tick.ts:80,103`; `observe.ts:2377`; `ledger.ts:141`; `scoring.ts:968` | source-verified | PASS |
| Tool plumbing | `registry.ts:578,714,736,802`; `runner/dispatcher.ts:835`; `runner/tool-validation.ts:39` | source-verified | PASS |

## Evidence classes
- **source-verified** — read from current `src/` during this audit.
- **committed-artifact** — `catalog/data/equipment.json` values; dated evidence only.
- **historical** — prior-audit IDs only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed 365-day run; no profitability claim; no runtime second-season decay measurement; no seed-1/reference inference.

## Now-fixed items (verified against current source)
1. **Pre-commit lodging alert** — `observe-alerts.ts:1081-1104`.
2. **Combine-only mount + 1 h switch charge** — `machinery.ts:701,636,777` with live callers.
3. **18% mismatch loss reachable/priced** — `harvest.ts:347-360` via harvest work-order handler.
4. **Storm/cold header damage + flood protection** — live callers in `machinery-system.ts` / `infrastructure-assets.ts` / `registry/infrastructure.ts:802`.
5. **Source-owned capacity** — width from catalog, not caller-supplied.

## Stale claims removed from active findings
700000¢ resale mismatch book-vs-cash reframed as CH-04; missing combine-mount check; uncharged switch hour; dead mismatch branch; absent `repairStructureToolEntries` (now a documented slice); storm/cold skips; caller-controlled capacity.
