# Findings and fixes — heat-milk cold-chain farmer (re-run)

Severity-ranked, current source at commit `b22a8a34`. Every claim is `source-verified` by direct read; the committed counterfactual is additionally labeled `committed-artifact`. **No runtime probe was re-executed** in this re-run (no live model provider invoked).

## Open findings (5)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **MEDIUM** | No action ends a cooler failure | `source-verified` | `tools/registry/animal-care.ts:1756-1823`; `engine/livestock.ts:370` |
| F2 | **MEDIUM** | `get_herd_status` reports a binary dump share vs the graded authority | `source-verified` | `tools/registry/foundation.ts:514-522` vs `engine/observe-views.ts:2241` |
| F3 | LOW | Cooler service is all-or-nothing | `source-verified` | `animal-care.ts:1787-1823` |
| F4 | LOW | Full-dump sale rejection has no enabling tool | `source-verified` | `tools/livestock/registry-livestock-sales.ts:996-1001` |
| F5 | LOW | Quality discount split (grade vs spoilage/dump) is undocumented | `source-verified` | `engine/dairy-operations.ts:432-455,397-413` |

### F1 — MEDIUM — no action ends a cooler failure

`cool_tank` (`animal-care.ts:1756-1785`) resets `tankTempC` but leaves the `cooler_failure` event active; `service_cooler` (`:1787-1823`) installs capacity but likewise does not expire the event. `coolerFailure` is re-derived every tick by `isEventActive(state.events, 'cooler_failure', ticks)` (`livestock.ts:370`), so the warming band returns. There is no `repair_cooler` action anywhere in the registry.
**Fix:** add `manage_dairy action=repair_cooler` that writes/clears the persisted seam the event check reads, and attach `enablingTool: 'manage_dairy action=repair_cooler'` to the `COOLER_FAILURE` dump notice and sale result.

### F2 — MEDIUM — binary dump share in `get_herd_status`

`foundation.ts:518-521` computes `dumpShare: (tankTempC > 3 || cooler?.working === false) ? 1 : 0`, while `buildObservation`'s `observe-views.ts:2241` uses `tankDumpShare(herd.tankTempC ?? 3)`. Two tools therefore disagree on the same herd's cold-chain loss. The same file also disagrees on `droughtForageFactor` (`:531-533` uses regime only) and `predationRiskBand` (`:525-530` uses event counts) — see the sibling audit folders.
**Fix:** make `foundation.ts` project through the `observe-views.ts` helpers instead of duplicating derivations.

### F3 — LOW — all-or-nothing cooler service

`service_cooler` charges a flat `COOLER_SERVICE_COST_CENTS` (`animal-care.ts:1788-1822`) with no partial tier, so a cash-poor agent cannot make a bounded cooling improvement.
**Fix:** add a bounded `partial` fraction that installs `requiredCoolerCapacityCPerTick(ambientC) × fraction` at a proportional cost.

### F4 — LOW — no enabling tool on full-dump sale rejection

`registry-livestock-sales.ts:996-1001` returns `COOLER_FAILURE` with data only. The alert path already attaches `manage_livestock` via `salesAlertEnablingTool` (`observe-alerts.ts:2341`, `observe-views.ts:2969`); the sale result does not.
**Fix:** add `enablingTool: 'manage_livestock action=cool_tank'` (or `repair_cooler` once F1 lands).

### F5 — LOW — undocumented quality-discount split

`milkGrade` (`dairy-operations.ts:432-455`) prices fat/protein/SCC only; heat loss is a separate dump + spoilage multiplier at settlement. Docs that equate "quality discount" with one grade label mislead the agent. No runtime defect.
**Fix:** document the split in `lat.md/livestock.md#Dairy and processing`, or fold temperature into `milkComponentPricing` with one authority.

## Previously reported, now fixed

| Prior finding | Current status | Evidence |
|---|---|---|
| WARM_TANK alert dead code (`dumpShare: 0`) — HIGH | **RESOLVED.** `observe-alerts.ts:1317-1326` passes graded `tankDumpShare(...)`; `dairy-operations.ts:385-393` raises WARM_TANK for warm non-failed tanks. | `source-verified` |
| No published cold-chain profit counterfactual — MEDIUM | **RESOLVED.** Lens `heat-milk-cold-chain-farmer` declared at `lifecycle-drivers-environmental.ts:823` and published in `docs/reference/scripted-year-baseline.json`. | `committed-artifact` + `source-verified` |
| Dairy alerts lacked next-step tool | **PARTIALLY RESOLVED.** `salesAlertEnablingTool` maps `dairy:` → `manage_livestock` (`observe-alerts.ts:2341`); the sale-result gap remains as F4. | `source-verified` |

## Working mechanics (no fix needed)

Ambient wiring `runWx.tMaxC → dairyTankTick.ambientC` (`livestock.ts:370,499`; `livestock-tick.ts:1179-1189`); graded `tankDumpShare` and real milk removal (`livestock-tick-helpers.ts:516,533`); priced dump ledger (`livestock-tick.ts:549-568`); `bind_tank`/`cool_tank`/`service_cooler` mutations with enabling tools (`animal-care.ts:1711-1823`); observation fields `tankTempC`, `coolerWorking`, `coolerCapacityCPerTick`, graded `dumpShare` (`observe-views.ts:2228-2244`); generated schema keys for dairy args (`input-schema-fallbacks.ts#fallbackArgKeysFor:881-896`); settled cash loss through `sellLivestockProduct` (`registry-livestock-sales.ts:986-1026`).
