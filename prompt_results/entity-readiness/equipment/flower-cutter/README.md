# The flower cutter (`flower_cutter`) — individual-entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The catalog identity and exact `[cut_flowers, sunflower_flowers]` scope, the 7-day buy/lease path, the qualified-crew per-cut labour posting, the flower-cut settlement through the `harvest` work order, wear/service/breakdown, repair, lay-up/cold-start, resale/auction/NAV and the rejection/recovery codes are all source-wired. The advertised `cut_flowers` work-order operation is dead (no crop-scope gate, no settlement), cooler capacity is advisory at cut time, the crew specialty is not required on the settled path, and the flower-cut observation omits bloom-window/rain/per-cut-labour detail. |
| Economic viability | Not established. No fixed-seed 365-day run was performed. Source arithmetic shows a used unit is minted at roughly 41% of the 450,000c cash paid, and no paired wage-vs-bunch-revenue measurement was made. |

## Scope and audit frame

One machine entity: `flower_cutter`, catalog display name "Flower cutting bar and bunching wagon", a T1 tractor-mounted mower needing 55 hp, 2.4 m working width, 2.5 ac/h published capacity, 850,000c new / 450,000c used / 19,000c per month lease, 7-day lead, capabilities `["harvest", "cut_flowers"]`, `crop_scope = ["cut_flowers", "sunflower_flowers"]` (source-verified: `src/farmbench/catalog/data/equipment.json#flower_cutter`).

Audit persona frame (declared, **not executed** — no runtime probe was authorized): fixed seed `3`, ruleset `standard`, opening scenario = the committed starting farm (75 hp and 150 hp tractors in the opening fleet, two annual repeat-cut flower crops), horizon 365 days / 1,460 ticks, four phases per day. This frame is used only to read source arithmetic; it does not claim any dispatcher path succeeds. Seed-1 or generic reference profitability is not assumed to prove this machine works.

No `bun test`, full check chain, live model provider or fixed-seed dispatcher probe was run. Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Stage index

| # | Stage document | Verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Acquisition: cash, lease, lead time and used condition](02-acquisition-cash-lease-lead.md) | Partially functional |
| 3 | [Crop scope and the no-combine-fallback rule](03-crop-scope-no-combine-fallback.md) | Partially functional |
| 4 | [Crew operability, qualification and per-cut labour](04-crew-qualification-per-cut-labour.md) | Partially functional |
| 5 | [Best and worst field conditions](05-field-conditions.md) | Fully functional |
| 6 | [Settings and calibration](06-settings-calibration.md) | Partially functional |
| 7 | [Operation, capacity, buffers and refuelling](07-operation-capacity-refuel.md) | Partially functional |
| 8 | [Wear, service and breakdown](08-wear-service-breakdown.md) | Fully functional |
| 9 | [Repair and parts](09-repair-parts.md) | Fully functional |
| 10 | [Winter lay-up and cold start](10-winter-layup-cold-start.md) | Fully functional |
| 11 | [Interaction with the crop and enterprise served](11-crop-enterprise-interaction.md) | Partially functional |
| 12 | [Resale, auction and NAV](12-resale-auction-nav.md) | Partially functional |
| 13 | [Failure modes and recovery](13-failure-modes-recovery.md) | Fully functional |
| 14 | [Profit, invariants and repeatability](14-profit-invariants-repeatability.md) | Not verifiable |

## Findings at a glance

High 1 · Medium 3 · Low 2 — see [findings-and-fixes.md](findings-and-fixes.md).

Top findings: **FC-H1** (the advertised `cut_flowers` work-order operation has no crop-scope gate and no settlement), **FC-USED-NAV** (a used cutter mints NAV at ~41% of cash paid), **FC-M1** (cooler capacity is advisory at cut time).

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and "Resolved since prior audit" items.
- [verification.md](verification.md) — evidence classes, inspected sources, probes and limits.
