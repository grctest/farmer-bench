# Partial plan of attack - Automation, infrastructure & energy

> Scope: the 22 partially-supported reports grouped because they share the Equipment-desk automation list, the Water & Energy desk asset rows, the Power panel, the unread power seam and the generic action dialog. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): power & backup card, automation asset cards, nightly log, infrastructure watch, energy site card, rule-bound state.
- **Still open in this area**: No area report is below Partially supported. The remaining Phase 2/3 `[L]` items in this doc (automation rule editor, outage history) are still open.
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

Every member is the same loop: buy a capital asset (machine, work, energy site), keep it powered and serviced, and read its nightly or seasonal consequence. The shared surfaces are the automation records in `equipment-desk.tsx`, the drainage/asset rows in `water-desk.tsx`, `PowerPanel` (`power-panel.tsx`), the generic `action-dialog.tsx`, and two already-projected but unread seams - `desks.infrastructure.power` and `desks.infrastructure.assetWatch` (`observe-views.ts:2253,2297`). One asset card, one power card, one nightly log and one guided-verb pass lift most of the group.

## Reports covered (22)

- **Automation (9):** plan-prompt/automation-01-auto-feeder.md, plan-prompt/automation-02-robotic-milker.md, plan-prompt/automation-03-auto-scraper.md, plan-prompt/automation-04-ventilation-controller.md, plan-prompt/automation-05-irrigation-controller.md, plan-prompt/automation-06-grain-dryer-controller.md, plan-prompt/automation-07-egg-collector.md, plan-prompt/automation-08-generator-auto-transfer.md, plan-prompt/automation-09-security-camera.md
- **Energy (4):** plan-prompt/energy-01-solar-array.md, plan-prompt/energy-02-wind-turbine.md, plan-prompt/energy-03-biogas-digester.md, plan-prompt/energy-04-power-export-meter.md
- **Infrastructure & structures (9):** plan-prompt/infra-01-ditch.md, plan-prompt/infra-02-culvert.md, plan-prompt/infra-03-lane.md, plan-prompt/infra-04-field-entrance.md, plan-prompt/infra-05-fence.md, plan-prompt/infra-07-pump.md, plan-prompt/infra-08-generator.md, plan-prompt/infra-12-controlled-drainage-outlet.md, plan-prompt/infrastructure-09-flower-cooler.md

## Where each member lands

- **Automation list → asset cards + nightly log (`equipment-desk.tsx`):** automation-01, 02, 03, 04, 05, 06, 07, 08, 09.
- **Power panel → Power & backup card (`power-panel.tsx` over the power seam):** automation-08, infra-08, energy-04, automation-09.
- **Water & Energy asset rows → infrastructure watch card (`water-desk.tsx` over `assetWatch`):** infra-01, 02, 03, 04, 05, 07, 12.
- **Storage desk → flower cooler card (`storage-desk.tsx`):** infrastructure-09.
- **Energy site/export → Energy card and meter (`shop-dialog.tsx`, `market-depth.tsx`):** energy-01, 02, 03, 04.
- **Generic dialog → guided verbs with real previews (`action-dialog.tsx`):** all 22 need at least one verb, the sharpest being automation-01..09 and infra-01..08.

## Shared gaps

- **Assets arrive as generic records, not entities.** `automation-plan.ts:39-57` is a field-name regex over `EntityRecordView`, and infrastructure assets project as kind `asset` (`records.ts:78-83`), so a feeder, milker, pump and camera all render as the same key/value row - repeated in automation-01..09, infra-01..08.
- **The nightly outcome is written and never read.** Automation notices go to `state.notices` (`automation.ts:131-180`) and no `_astro` component renders them; a no-op night is indistinguishable from a fed herd - automation-01, 02, 03, 04, 06, 07, 08.
- **The power seam is projected but unused.** `gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`, `installedAutomationLoadKw`, `generatorReserveHours` and `pausedAutomation` (`observe-views.ts:2297-2313`) have no reader; `PowerPanel` infers backup from record fields (`power-plan.ts:209-236`) - automation-08, infra-08, energy-04, automation-09.
- **`assetWatch` is computed every turn and never consumed.** A grep for `assetWatch` in `src/_astro` returns nothing, while the water desk reads only the thinner `assets` slice (`water-desk.tsx:366-373`) - infra-01, 02, 03, 04, 07, 12.
- **The Drainage card's kind filter hides real assets.** Pump, fence, generator and cooler fall outside `water-desk.tsx:369-373`, so there is no card, no deadline and no inspect/repair entry - infra-05, 07, 08, infrastructure-09.
- **No automation or infrastructure verbs in the guided catalog.** `buy/set/service/sell_automation`, `inspect/repair_infrastructure_asset`, `refuel_generator`, `report_grid_outage`, `manage_water_ops` and `activate_work_order` are specialist tools only (`action-catalog.ts`, `operations.ts:673-905`), and `PreviewResult.details` is too thin to preview them - all 22.
- **Energy is a generic record with a raw export slice.** `field.energyUse` is ignored by the map (`view-model.ts:130`), the export slice is typed `unknown` (`protocol.ts:814`) and camelCase keys render as facts (`market-depth.tsx:594-638`) - energy-01..04.
- **Codes and glossary terms fall through.** `explainCode` has no copy for `INSPECTION_DEFECT`, `GRID_DOWN`, `POWER_UNAVAILABLE`, `FENCE_DOWN`, `IRRIGATION_ASSET_FAILED` (`language.ts:3-57`) and the glossary has no ditch, lane, pump, standby or controlled-drainage entry (`glossary.ts`).
- **Nothing connects a refusal to a fix.** The lane/entrance pause is stored as `paused_weather` (`scheduler/index.ts:977-984`) and printed as "resume when conditions clear", a pump failure returns `IRRIGATION_ASSET_FAILED`, and the `enablingTool` in the notice is dropped by the Inbox tabs (`journal-panel.tsx:346-362`) - infra-03, infra-04, infra-07, automation-02.

## Shared foundations (build once)

- **Power & backup card.** One card (compact in the Hud, full in Water & Energy) that reads `desks.infrastructure.power` into `power-panel.tsx`: grid lamp with words, cause, days remaining, generator kW/fuel, nights-left estimate with a hard two-night tick, a machine list with `on backup` badges and paused automation - serves automation-08, infra-08, infra-07, energy-04, automation-09.
- **Automation asset card + status slice.** Project `get_automation_status` (`operations.ts:779-830`: `wornOut`, `serviceDue`, `enablingTool`, `labour`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`) into a typed slice and render per-asset cards in `equipment-desk.tsx` - serves automation-01..09.
- **Nightly farm-log card.** Project the automation notices into a bounded list entry (day, asset, delivered quantity, exact miss reason) with a fix link - serves automation-01..09 and the outage story in infra-08.
- **Infrastructure watch list.** Consume `assetWatch` in `water-desk.tsx`: one row per asset with kind, condition, due day/countdown, service chips and `affects`, plus a detail card and blocked-field banner - serves infra-01, 02, 03, 04, 05, 07, 12.
- **Energy site card + meter.** Type the energy/export slice, add an Energy section to the Shop and a site card with condition, kW, meter and settle/sell verbs - serves energy-01..04 and the export half of automation-08.
- **Guided verbs + honest previews.** Add catalog entries for the automation, power and infrastructure verbs and return real `PreviewResult.details` (capital, upkeep, kW, cap, gate, fee, proceeds, NAV) so `action-dialog.tsx` can preview them - serves all 22.

## Plan of attack

- **Phase 1 - Shared seams (P0):**
  - `[M]` Power & backup card: Hud grid lamp + Water & Energy panel reading the power seam, two-night reserve tick, machine/backup table, refuel and report-outage dialogs with litres/cost/nights preview, and a generator-vs-transfer-switch explainer - serves: plan-prompt/automation-08-generator-auto-transfer.md, plan-prompt/infra-08-generator.md, plan-prompt/energy-04-power-export-meter.md.
  - `[M]` Automation asset cards from `get_automation_status`: condition gauge with a 10% tick, kW chip, rule chip, target, last run/outcome, `h saved / h needed`, service-due chip, sell and autonomy label - serves: 9 automation reports (automation-01..09).
  - `[S]` Rule drawer rebuild: rule picker with plain-language summaries, a target picker per rule (herd, pen, flock, barn, pivot, pasture), a "what this rule does" paragraph and an explicit unbound state with a primary `Bind rule` - serves: plan-prompt/automation-01-auto-feeder.md, plan-prompt/automation-05-irrigation-controller.md, plan-prompt/automation-02-robotic-milker.md.
  - `[M]` Nightly farm-log card: one line per execution with day, asset, delivered kg/eggs/bu and the exact miss reason (`did not run: no power`, `ran, delivered 0 kg - no feed in inventory`), each with a fix link; a no-op must never read "applied" - serves: 9 automation reports.
  - `[M]` Infrastructure watch card: `assetWatch` rows and detail sheets with due/overdue countdown, service chips, Inspect/Repair verbs, a blocked-field banner (`Repair ditch`, `Choose another field`) and NAV/storm receipts - serves: plan-prompt/infra-01-ditch.md, plan-prompt/infra-02-culvert.md, plan-prompt/infra-03-lane.md, plan-prompt/infra-04-field-entrance.md.
- **Phase 2 - Power and asset detail (P1):**
  - `[M]` Energy site & export meter: Shop Energy card with capital/kW/PR/payback, field eligibility chip and map marker, site card (condition, capacity, meter, settle), export meter card with quote and disabled reasons, settlement receipt with meter credit and history - serves: plan-prompt/energy-01-solar-array.md, plan-prompt/energy-02-wind-turbine.md, plan-prompt/energy-04-power-export-meter.md.
  - `[M]` Security camera & deterrence: camera card with condition/power/rule and a state-chosen primary button, 30-day theft strip, labelled deterrence contributions (`Camera 25% - Patrol fresh 10% - Exposure x1.2`), purchase honesty note, four-step checklist, service and sell flows - serves: plan-prompt/automation-09-security-camera.md.
  - `[M]` Irrigation controller & work-order card: pivot-tuning and timer sub-cards with labelled threshold/amount inputs, live moisture-vs-40% line, a work-order card with status chip and `Activate run`, and a field moisture strip with a threshold tick - serves: plan-prompt/automation-05-irrigation-controller.md.
  - `[M]` Dryer batch planner: lot picker limited to wet lots, moisture gauge with a hatched wet band and 15% target, bushels slider capped at the published maximum, heat-limit note, fuel-gallon/delivery cost preview and a wet-grain alert with a spoilage window - serves: plan-prompt/automation-06-grain-dryer-controller.md.
  - `[S]` Controller sub-cards for the other machines: milker herd milking chip plus "stamps the day, creates no milk", egg morning card with dozens/price/withdrawal chip on the Sell action, scraper pen-cleanliness sparkline with a without-scraper line, ventilation frost-tonight chip and health-support attribution - serves: plan-prompt/automation-02-robotic-milker.md, plan-prompt/automation-07-egg-collector.md, plan-prompt/automation-03-auto-scraper.md, plan-prompt/automation-04-ventilation-controller.md.
  - `[M]` Fence & pasture containment: unified fence card that states the two models (paddock flag vs perimeter asset), served pastures and herds, repair sheet with restored list, and a theft receipt with the fence's share of the factor - serves: plan-prompt/infra-05-fence.md.
  - `[M]` Controlled drainage outlet: open/hold segmented control, retention gauge with both captions, effective-drainage before/after, blocked-since day, work-window strip with the 7-day forecast limit, what-if sheet, release reminder and release receipt with undo - serves: plan-prompt/infra-12-controlled-drainage-outlet.md.
- **Phase 3 - Long tail (P2):**
  - `[S]` Biogas digester loop: herd-gate dialog with current head and a `Grow your herd` link, digester and digestate cards, application preview (kg, N only), settlement receipt and a NAV asset/liability line - serves: plan-prompt/energy-03-biogas-digester.md.
  - `[S]` Flower cooler card: capacity bar, temperature/RH row shipped read-only as `Fixed at build`, bunch shelves with grade chips and a grade forecast strip, sale gate, nightly line and build/resale card - serves: plan-prompt/infrastructure-09-flower-cooler.md.
  - `[S]` Pump card & blocked-order banner: pump row with condition/due, pressure state only when the engine publishes it, `IRRIGATION_ASSET_FAILED` banner with `Repair pump` / `Queue`, and the stock-water cause line - serves: plan-prompt/infra-07-pump.md.
  - `[S]` Language & form hygiene pass: `explainCode` copy for every infrastructure, power and automation code, glossary entries (ditch, culvert, lane, pump, standby, transfer switch, retention, deterrence), and `SchemaForm` honouring `readOnly` so manual forms stop inviting ignored input - serves: plan-prompt/energy-04-power-export-meter.md, plan-prompt/infra-01-ditch.md, plan-prompt/infra-08-generator.md and the long tail of all 22.
  - `[S]` AI-cockpit asset rows: a read-only watchlist per desk row (automation condition series, power timeline, boundary exposure, outlet changes) sourced from the transcript, with the model's calls and the notices each produced - serves: plan-prompt/automation-09-security-camera.md, plan-prompt/infra-04-field-entrance.md, plan-prompt/infra-12-controlled-drainage-outlet.md.

## Core dependencies

- **Power data exists; per-load priority does not.** The seam carries grid cause, days, fuel, load kW and reserve hours, but no per-load priority list or generator condition/service factor - show the aggregate and the paused automation ids, and mark priority as not published until the engine projects it.
- **No pump-to-power wiring.** `No power - pump idle` has no engine backing today (infra-07); the power card must not claim the pump is idle for power reasons until that seam exists.
- **No barn interior climate.** `TurnContext` carries outdoor weather only (`protocol.ts:1191-1219`), so the ventilation card shows outdoor temperature and frost risk with an honest `Barn interior not measured` row instead of an invented heat index.
- **No cooler setpoint tool.** Temperature and RH are constants stamped at build (`structures.ts:416-417`); ship the setpoint row read-only with the reason, never a fake dial.
- **Energy provenance gaps.** The export slice is `unknown`, digestate has a synthetic product id absent from the catalog and `navBreakdown` ignores the digester; the cards show `Not published` for those rows until the projections land.
- **Work-window horizon.** The forecast is capped at 7 days with a rising error scale, so the outlet ribbon shows `7 days shown - forecast limit` rather than a 14-day promise.

## Quick wins

- `[S]` Guided catalog verbs for automation buy/bind/service/sell and infrastructure inspect/repair, with `PreviewResult.details` carrying the numbers the dialogs need.
- `[S]` Unbound rule state on the automation drawer ("No rule bound - nothing will run") with a primary `Bind rule`, which alone fixes a whole class of silent-idle nights.
- `[S]` Blocked-field banner from the existing gate data (`Field 4 work is blocked - ditch D-2 has failed`) with `Repair` and `Choose another field`.
- `[S]` `SchemaForm` readOnly support plus `explainCode`/glossary copy, which removes the "type what the engine ignores" and "read a code as a sentence" failures across the group.

## Risks to this group

- **Panel sprawl.** Nine automation kinds and nine infrastructure kinds invite one panel each; every item above must ride the one Automation card, the one watch card or the one Power card, with sub-cards only where the engine publishes distinct state (pivot tuning vs timer, grid vs generator vs meter).
- **Pretending the engine publishes what it does not.** Pressure state, barn interior climate, cooler setpoints, per-load priority and pump-power wiring are not in the projections; the cards must say `Not published` with a reason rather than derive a plausible number client-side.
- **Duplicating the parent plan.** `infra-06-gate`, `infra-10-farm-security-controls` and the yard/flood machinery work are in `PLAN_OF_ATTACK.md` WS4/WS6; this doc only covers the 22 members and borrows their desks rather than re-planning them.

## Exit criteria

- Re-run the group's 22 prompts; every verdict stays the same or improves (none drops), and the ledger is regenerated with `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py`.
- A student can answer "is the grid up, how many nights of backup are left, and which machines stopped?" from the Hud power card without opening More tools.
- Every automation card shows last run and outcome, including no-op nights, and every no-op states its reason and a fix link.
- Every infrastructure asset in this group is reachable from the Water & Energy desk with its condition, due countdown and an Inspect/Repair verb; no asset renders only as a generic record row.
