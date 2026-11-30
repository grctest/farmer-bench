# Findings and fixes — heat-milk cold-chain farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read unless labeled `[committed-artifact]` (declared in the reference baseline). A finding stays open only if it still reproduces in current source; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Ambient wiring, graded dumping and settlement remain live. Five findings remain (2 medium, 3 low): nothing ends a cooler failure, `get_herd_status` still reports a binary dump share, and three lower-scope gaps persist. Three prior items are resolved.

## Open findings (5)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | MEDIUM | No action ends a cooler failure | `[source-verified]` | `tools/registry/animal-care.ts` `cool_tank`/`service_cooler`; `engine/livestock.ts` coolerFailure derivation |
| F2 | MEDIUM | `get_herd_status` still reports a binary dump share; `headWeightedTankTempC` has no live caller | `[source-verified]` | `tools/registry/foundation.ts:521`; `engine/dairy-operations.ts#headWeightedTankTempC` |
| F3 | LOW | Cooler service is all-or-nothing | `[source-verified]` | `tools/registry/animal-care.ts#service_cooler` |
| F4 | LOW | Full-dump sale rejection has no enabling tool | `[source-verified]` | `tools/livestock/registry-livestock-sales.ts` COOLER_FAILURE rejection |
| F5 | LOW | Quality-discount split (grade vs spoilage/dump) is undocumented | `[source-verified]` | `engine/dairy-operations.ts` `milkGrade`/`tankDumpShare`; `lat.md/livestock.md` |

### F1 — MEDIUM — No action ends a cooler failure

`cool_tank` only resets `tankTempC`; `service_cooler` installs capacity with `working:true`, but neither clears the persisted `cooler_failure` event. `coolerFailure` is re-derived every tick from `isEventActive(state.events,'cooler_failure',...)`, so the warming band returns. No `repair_cooler` action exists in the registry.
**Fix:** add `manage_dairy action=repair_cooler` that clears the event seam read by the nightly derivation, and attach it as `enablingTool` on the COOLER_FAILURE notice and sale rejection.
**Regression scenarios:** positive — after `repair_cooler`, the next tick derives `coolerFailure=false` and tank temp stops climbing; negative — with only `cool_tank`/`service_cooler`, the failure re-arms and saleable milk keeps dumping.

### F2 — MEDIUM — Binary dump share in `get_herd_status`

`foundation.ts:521` computes `dumpShare` from `tankTempC > 3 || cooler.working === false` (0 or 1), while observation and `get_dairy_status` use graded `tankDumpShare(tankTempC)`. The new `headWeightedTankTempC` is exported but has no caller, so the graded authority never reaches this read tool.
**Fix:** call `headWeightedTankTempC`/`tankDumpShare` in `foundation.ts` instead of duplicating the binary derivation.
**Regression scenarios:** positive — status and observation report the same graded share for a warm-but-working tank; negative — a warm tank still reads full loss (1) in status while observation reads a partial share.

### F3 — LOW — Cooler service is all-or-nothing

`service_cooler` charges a flat `COOLER_SERVICE_COST_CENTS` with no partial tier, so a cash-poor agent cannot make a bounded improvement.
**Fix:** add a `partial` fraction installing `requiredCoolerCapacityCPerTick(ambientC) * fraction` at proportional cost.
**Regression scenarios:** positive — a partial service improves capacity by the requested fraction at proportional cost; negative — the agent must pay full cost or make no improvement.

### F4 — LOW — Full-dump sale rejection has no enabling tool

The COOLER_FAILURE sale rejection returns only `{ productId, tankTempC, tankDumpShare }`. The alert path now carries `manage_dairy action:cool_tank`, but the sale result does not.
**Fix:** add `enablingTool: 'manage_dairy action:cool_tank'` (or `repair_cooler` once F1 lands) to the rejection data.
**Regression scenarios:** positive — a rejected sale names the next action; negative — an agent querying only the sale tool gets no next step.

### F5 — LOW — Quality-discount split undocumented

`milkGrade` prices components; heat loss is a separate graded dump plus `milkSpoilageShare` at settlement. Docs equating "quality discount" with one grade label can mislead; this is a documentation defect, not a runtime one.
**Fix:** document the split in `lat.md/livestock.md#Dairy and processing` or fold temperature into one pricing authority.
**Regression scenarios:** positive — docs describe both the grade and temperature-loss paths; negative — a reader assumes one grade label captures heat loss.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| WARM_TANK dead code (`dumpShare: 0`) — HIGH | RESOLVED `[source-verified]` | `dairy-operations.ts#tankDumpNotice` + graded publish at `observe-alerts.ts:1317-1326` |
| No published cold-chain counterfactual — MEDIUM | RESOLVED `[committed-artifact]` + `[source-verified]` | lens at `lifecycle-drivers-environmental.ts:826` |
| Dairy alerts lacked a next-step tool | RESOLVED for the alert path `[source-verified]` | `observe-alerts.ts:1254-1261` (`manage_dairy action:cool_tank`); residual sale-path gap is F4 |

## Evidence chain (no fix needed)

`ambientC: runWx.tMaxC` reaches `dairyTankTick` (`livestock-tick.ts`) → graded `tankDumpShare` and real milk removal (`livestock-tick-helpers.ts`) → priced dump ledger → `bind_tank`/`cool_tank`/`service_cooler` mutations with enabling tools (`animal-care.ts`) → `tankTempC`/`coolerWorking`/graded `dumpShare` in observation (`observe-views.ts`) → `sellLivestockProduct` settlement (`registry-livestock-sales.ts`). No live provider or full suite was run.
