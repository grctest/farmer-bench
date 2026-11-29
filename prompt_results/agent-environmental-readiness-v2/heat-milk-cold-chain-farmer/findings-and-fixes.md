# Findings and fixes — heat-milk cold-chain farmer (re-run against current source)

Severity-ranked against working tree `b170effb`. Every claim is `source-verified` by direct read unless additionally labeled `runtime-probed` or `committed-artifact`. **A finding is listed as open only if it still reproduces against current source; resolved items are moved to the table at the bottom.**

**Verdict:** Ambient wiring, graded dumping and settlement are live. No tool ends a cooler failure and `get_herd_status` reports a binary dump share. 5 open findings (2 medium, 3 low); three prior items resolved.

## Open findings (5)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **MEDIUM** | No action ends a cooler failure | [source-verified] | `tools/registry/animal-care.ts:1756-1828; engine/livestock.ts:370` |
| F2 | **MEDIUM** | `get_herd_status` reports a binary dump share vs the graded authority | [source-verified] | `tools/registry/foundation.ts:514-522; engine/dairy-operations.ts:317; tools/registry/animal-care.ts:1841` |
| F3 | **LOW** | Cooler service is all-or-nothing | [source-verified] | `tools/registry/animal-care.ts:1787-1828` |
| F4 | **LOW** | Full-dump sale rejection has no enabling tool | [source-verified] | `tools/livestock/registry-livestock-sales.ts:996-1002` |
| F5 | **LOW** | Quality-discount split (grade vs spoilage/dump) is undocumented | [source-verified] | `engine/dairy-operations.ts:317-330,397-413,432; engine/registry-livestock-sales.ts:988-1026` |

### F1 — MEDIUM — No action ends a cooler failure

`cool_tank` (`:1756-1785`) resets `tankTempC` only; `service_cooler` (`:1787-1828`) installs capacity and `working:true` but neither clears the `cooler_failure` event. `coolerFailure` is re-derived each tick by `isEventActive(state.events,'cooler_failure',...)` (`livestock.ts:370`), so the warming band returns. No `repair_cooler` action exists anywhere in the registry `[source-verified]`.

**Fix:** Add `manage_dairy action=repair_cooler` that clears the persisted seam the event check reads, and attach it as `enablingTool` on the COOLER_FAILURE dump notice and sale result.

### F2 — MEDIUM — `get_herd_status` reports a binary dump share vs the graded authority

`foundation.ts:518-521` computes `dumpShare = (tankTempC > 3 || cooler.working === false) ? 1 : 0`, while `buildObservation` and `get_dairy_status` use graded `tankDumpShare(tankTempC)` (`observe-views.ts:1972`, `animal-care.ts:1841`). Two tools disagree on the same herd's loss. The same helper also diverges on drought and predation bands (sibling lenses).

**Fix:** Make `foundation.ts` project through the `observe-views.ts`/`dairy-operations.ts` helpers instead of duplicating derivations.

### F3 — LOW — Cooler service is all-or-nothing

`service_cooler` charges a flat `COOLER_SERVICE_COST_CENTS` with no partial tier, so a cash-poor agent cannot make a bounded cooling improvement.

**Fix:** Add a `partial` fraction installing `requiredCoolerCapacityCPerTick(ambientC) * fraction` at proportional cost.

### F4 — LOW — Full-dump sale rejection has no enabling tool

The `COOLER_FAILURE` sale rejection returns only `{ productId, tankTempC, tankDumpShare }` (`:998-1002`). The alert path now attaches `enablingTool: 'manage_dairy action:cool_tank'` (`observe-alerts.ts:1254-1261`), but the sale result does not.

**Fix:** Add `enablingTool: 'manage_dairy action:cool_tank'` (or `repair_cooler` once F1 lands) to the rejection data.

### F5 — LOW — Quality-discount split (grade vs spoilage/dump) is undocumented

`milkGrade` prices components; heat loss is a separate graded dump (`tankDumpShare`) plus `milkSpoilageShare` applied at settlement. Docs that equate 'quality discount' with one grade label can mislead; this is a documentation defect, not a runtime one.

**Fix:** Document the split in `lat.md/livestock.md#Dairy and processing` or fold temperature into one pricing authority.

## Previously reported — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| WARM_TANK alert dead code (`dumpShare: 0`) — HIGH | RESOLVED — `tankDumpNotice` (`dairy-operations.ts:375-394`) and graded publish at `observe-alerts.ts:1317-1326`. | [source-verified] |
| No published cold-chain counterfactual — MEDIUM | RESOLVED — lens at `lifecycle-drivers-environmental.ts:826`, present in committed reference. | [committed-artifact] + [source-verified] |
| Dairy alerts lacked a next-step tool | PARTIALLY RESOLVED — alert now carries `manage_dairy action:cool_tank` (`observe-alerts.ts:1260`); sale result still lacks it (F4). | [source-verified] |

## Working mechanics (no fix needed)

- `ambientC: runWx.tMaxC` reaches `dairyTankTick` (`livestock-tick.ts:1179-1189`) `[source-verified]`.
- Graded `tankDumpShare` and real milk removal (`livestock-tick-helpers.ts:516,533`); priced dump ledger (`livestock-tick.ts:549-568`).
- `bind_tank`/`cool_tank`/`service_cooler` mutations with enabling tools (`animal-care.ts:1711-1828`).
- Observation fields `tankTempC`, `coolerWorking`, graded `dumpShare` (`observe-views.ts:1972`, `animal-care.ts:1836-1841`).
- Generated schema keys for dairy args and settled cash loss through `sellLivestockProduct` (`registry-livestock-sales.ts:988-1026`).
