# Partial plan of attack - Equipment & fleet

> Scope: the 39 partially-supported reports grouped because they share the Equipment desk, the machine dossier, the generic work-order dialog and the Storage desk. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): dealer browser/compare, machine identity page, calibration state, structure detail, loader bay, work-order receipt.
- **Still open in this area**: `plan-prompt/equipment-24-lime-capable-spreader.md` and `equipment-27-forage-cutter.md` (Needs core work - soil pH projection, forage actions and quality projection).
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

Every member is the same player loop: acquire a machine, mount the right implement, run a pass, read the consequence and service the asset. The shared surfaces are the fleet table and machine dossier (`src/_astro/src/components/game/equipment-desk.tsx`), the generic action dialog (`action-dialog.tsx`), the single-button shop (`shop-dialog.tsx:124-133`) and the Storage desk for structures. One identity fix, one calibration resolver, one pass-card shell and one structure page lift most of the group; the remaining items are the per-machine settings that make each pass honest.

## Reports covered (39)

- **Tractors (3):** plan-prompt/equipment-01-utility-tractor-75.md, plan-prompt/equipment-02-row-crop-tractor-150.md, plan-prompt/equipment-03-row-crop-tractor-300.md
- **Sprayer & combines (3):** plan-prompt/equipment-04-self-propelled-sprayer.md, plan-prompt/equipment-05-combine-class7.md, plan-prompt/equipment-06-combine-class9.md
- **Grain hauling (2):** plan-prompt/equipment-07-grain-truck-25t.md, plan-prompt/equipment-08-second-grain-truck.md
- **Loader & attachments (4):** plan-prompt/equipment-09-skid-loader.md, plan-prompt/equipment-39-skid-loader-bucket.md, plan-prompt/equipment-40-skid-loader-blade.md, plan-prompt/equipment-41-skid-loader-forks.md
- **Irrigation pivot (1):** plan-prompt/equipment-10-irrigation-pivot.md
- **Feed & dairy equipment (3):** plan-prompt/equipment-11-tmr-mixer.md, plan-prompt/equipment-12-milking-parlor.md, plan-prompt/equipment-13-bulk-milk-tank.md
- **Planters (2):** plan-prompt/equipment-14-planter-8row.md, plan-prompt/equipment-15-planter-16row.md
- **Spray & field prep (8):** plan-prompt/equipment-16-pull-type-sprayer-60ft.md, plan-prompt/equipment-17-chisel-plow-12ft.md, plan-prompt/equipment-18-field-cultivator-15ft.md, plan-prompt/equipment-19-subsoiler.md, plan-prompt/equipment-22-mulcher.md, plan-prompt/equipment-23-stone-picker.md, plan-prompt/equipment-25-mechanical-weeder.md, plan-prompt/equipment-26-row-hoe.md
- **Hay & forage (1):** plan-prompt/equipment-20-baler-hay-equipment.md
- **Specialty planting/lifting (4):** plan-prompt/equipment-28-potato-planter-4row.md, plan-prompt/equipment-29-potato-harvester-2row.md, plan-prompt/equipment-30-beet-defoliator-lifter.md, plan-prompt/equipment-42-flower-cutter.md
- **Headers (2):** plan-prompt/equipment-31-grain-header-20ft.md, plan-prompt/equipment-32-corn-header-8row.md
- **Storage & farmstead (6):** plan-prompt/equipment-33-grain-bin-and-silo.md, plan-prompt/equipment-34-root-storage-cellar.md, plan-prompt/equipment-35-grain-dryer.md, plan-prompt/equipment-36-barn-and-machine-shed.md, plan-prompt/equipment-37-fuel-tank-and-water-system.md, plan-prompt/equipment-38-greenhouse.md

## Shared gaps

- **The machine has no identity or asset page.** Fleet rows print catalog ids (`observation.ts:890`), and `MachineView` carries no catalog name, `powerHp` or `tier` (`protocol.ts:1018-1058`), so hp ceilings, widths and capacity cannot be explained - repeated in 01-03, 14-15, 31-32.
- **The shop is one button.** `shop-dialog.tsx:124-133` opens `buy_machine` with no dealer inventory, no new/used/lease compare, no lead-time pill and no suitability chips; the Guided form even hides the machine field - 01-10, 14-15, 23, 28-32, 39-41.
- **Calibration is a stamp table without judgement.** `equipment-desk.tsx:979-1039` prints days since but never the interval, due day, overdue tone or consequence, even though an overdue routine debits cash, costs 15% spray accuracy and 12% planter population - 04, 14, 16-19, 22, 28.
- **The real settings live in a JSON editor.** Depth, passes, shank spacing, header settings and rpm are hidden behind `Expert: extra arguments` (`action-dialog.tsx:200-210`) while the engine consumes and validates them - 17-19, 31-32.
- **No pre-pass preview and no post-pass receipt.** The player commits blind; afterwards the only trace is a journal line. The engine already computes loss, dockage, seedbed, fuel and wear - 05-07, 14, 16-19, 22-23, 25-26, 28-32, 42.
- **Refusals arrive as codes after submit.** No-till, wet ground, closed canopy, wrong header and wrong attachment are engine checks rendered as failures instead of a named reason plus next window - 16-18, 25-26, 31-32, 39-41.
- **Structures have half a page.** Fields the server already publishes - `stormDamagePct`, `floodProtected`, prep freshness, `curingDays`, the greenhouse block - are dropped by the whitelist or the record collector (`observation.ts:279-291`, `record-context.ts:37-78`) and never rendered - 33-38.
- **Attachments are accessories, not assets.** No loader bay, no mount state, no construct job card and no once-per-order receipt, so the bucket, blade and forks read as parts-table rows under the loader - 09, 39-41.

## Shared foundations (build once)

- **Dealer catalog projection -> one shop browser + compare sheet.** Add catalog fields to the client (`protocol.ts`, `sessions/observation.ts`) and render cards in `shop-dialog.tsx`. Serves 01-03, 10, 14-15, 23, 28-32, 39-41.
- **Machine asset page.** Extend `MachineView` (`protocol.ts:1018`) with catalog name, `powerHp`, `tier` and implement ceiling; one page per machine in `equipment-desk.tsx`. Serves nearly every member that says "no identity".
- **Work-order pass card shell.** One dialog in `action-dialog.tsx` shared by every `start_work_order` operation: conditions/window gate -> settings with safe ranges -> estimate -> confirm -> receipt. Serves 18 members.
- **Calibration state resolver.** Turn `calibrationBoard` (`machine-dossier.ts`) into state: interval, due day, overdue tone, consequence text and a CTA. Serves 04, 14, 16-19, 22, 28.
- **Structure detail page.** Render the already-projected storage fields in `storage-desk.tsx` with a cwt/t converter and stage chips. Serves 33-38.
- **Loader bay.** One component in `equipment-desk.tsx`: loader plus three attachment slots, mounted highlight, switch cost and a construct job card. Serves 09, 39-41.

## Plan of attack

- **Phase 1 - Fleet foundations (P0):**
  - `[M]` Dealer shop browser: catalog cards with real name, hp or width, tier, crop chips, new/used/lease rows and a lead-time pill, plus a three-way compare sheet with NAV impact. - serves: 15 (01-03, 10, 14-15, 23, 28-32, 39-41)
  - `[M]` Machine asset page: catalog identity, T1-T4 power explainer with implement ceiling, condition ring, hours, fuel, service countdown, resale/book value and an on-order/delivery tracker against the planting or harvest window. - serves: 13 (01-03, 06, 14-15, 28, 30-32, 39-41)
  - `[S]` Calibration gate chip: interval, due day, overdue tone, one-sentence consequence and a Calibrate CTA inside every work-order dialog. - serves: 8 (04, 14, 16-19, 22, 28)
  - `[M]` Work-order pass card shell: pre-pass preview (trafficability/window gate, settings with published safe ranges, fuel/hours/wear estimate, expected outcome) and post-pass receipt (acres, yield, attributed loss, fuel, hours, wear, cash). - serves: 18 (05-07, 14, 16-19, 22-23, 25-26, 28-32, 42)
- **Phase 2 - Field craft (P1):**
  - `[M]` Tillage decision panel: depth and pass controls out of the JSON editor, seedbed-quality and residue readouts, subsoiler compaction profile with a too-shallow verdict, before/after soil strip, and a refusal card naming the no-till policy or wet ground plus the next dry window. - serves: 3 (17-19)
  - `[M]` Spray wizard: label-gate checklist (certified applicator, wind band, buffer ring, PHI/REI dates), calibration-due consequence, weather-window strip, pollinator-notice verb and post-pass efficacy ticket. - serves: 2 (04, 16)
  - `[M]` Weed & stone pass rows: canopy clock with days to closure, seedbank trend, operator-skill chip, dockage cost, below-threshold arithmetic and an explicit "no survey" row. - serves: 3 (23, 25, 26)
  - `[S]` Cover & forage decision cards: mulch N-credit/residue preview with next-crop bonus and termination log; baler pre-bale moisture gauge with safe band, combustion alert and bale log. - serves: 2 (20, 22)
  - `[S]` Inherited-fleet framing: label the starting tractors "inherited - 65% condition, 3,200 h" on the asset page and offer "Replace or add one" so the first-tractor story is honest instead of a pitch for a machine already owned. - serves: 3 (01-03)
  - `[M]` Pivot planner upgrades: soil-moisture bands, bound-field chip, winterisation deadline chip, quoted burst-repair card with contractor fallback and an editable controller policy. - serves: 1 (10)
- **Phase 3 - Harvest, haul & headers (P1):**
  - `[M]` Header bay + harvest cockpit: combine/header mount with a 1-hour switch, settings sliders with live loss preview, mismatch modal (18% + dockage in bu and $, Switch header as default), grain-tank fill with unload prompt, wet-grain/full-bin gate with dryer shortcut, and a lot card attributing loss to header, settings or mismatch. Milestone juice only on the first header switch. - serves: 4 (05, 06, 31, 32)
  - `[M]` Truck load dialog + dispatch board: live payload/axle/GVW state with the exact reduction, CDL radius, per-lane cards with load, ETA and queue wait, and a with/without second-truck compare. - serves: 2 (07, 08)
- **Phase 4 - Specialty, livestock & farmstead (P1/P2):**
  - `[M]` Planter wizard: readiness checklist (tractor hp, seed, calibration, trafficability, window), window countdown on the field card, population-error preview, factory options and a coverage forecast for the 16-row. - serves: 2 (14, 15)
  - `[M]` Feed & dairy equipment: TMR Ration Builder with component chips, balance meter and milk-response card; milking session with stall view and cadence choice; bulk-tank volume/headroom, pickup and cooler-failure flow. - serves: 3 (11-13)
  - `[M]` Specialty lift cards: pre-lift dialog with stone/frost/bruise summary, cure and clamp panels with per-night sugar/tare, settlement sheet, cooler card, wage receipt and a flower readiness fix (bloom stage, not maturity). - serves: 4 (28-30, 42)
  - `[M]` Loader bay + attachment assets: three slots with mounted highlight and switch pill, attachment detail pages, and a construct job card with once-per-order receipt. - serves: 4 (09, 39-41)
  - `[L]` Farmstead structure pages: bin, cellar, dryer, barn/shed, fuel/water and greenhouse detail views that render the already-published fields; cwt/t converter, dryer batch planner, diesel tier ladder, stock-water freeze-vs-failure split, greenhouse climate dial and scout report. - serves: 6 (33-38)

## Core dependencies

- Catalog fields (`powerHp`, `tier`, width, ac/h, three prices, lead days) must reach the client through `MachineView`/protocol (`src/_elysia/app/src/protocol.ts:1018`, `sessions/observation.ts:887`). Until then shop cards show an honest "not published" row, never invented numbers.
- Storage, cellar and greenhouse fields are published then dropped (`observation.ts:279-291`, `record-context.ts:37-78`, `records.ts:139-155`). Forward them; show "awaiting projection" until then.
- `curingDays` is redacted from the lot projection (`observation.ts:292-311`): the cure day counter shows a band with a stated limitation until it is published.
- Per-cow milk, SCC, mastitis and hold are not in `TurnContext.herds` (`dairy-plan.ts:156-203`): the milking session stays herd-level.
- Potato harvester lift window: `EQUIPMENT_LIFTING_CROP` names only the beet set (`machinery.ts:126-128`); extend it before promising an order-window guard.
- `mulch` and `construct` have no human action-catalog entries (`action-catalog.ts`): Guided Farm cannot offer them until added.
- Flower cooler capacity: the prompt's 40 bunches is illustrative; the engine builds 2,400 (`infrastructure-assets.ts:373-385`). The UI shows the live number.

## Quick wins

- `[S]` Honest machine names: `observation.ts:890` falls back to the catalog id; join the catalog label. Visible in every fleet row and holdings card.
- `[S]` Calibration overdue chip plus one-sentence consequence in the dossier board.
- `[S]` No-survey honesty row instead of hiding a field from the stone/weed planner (`field-pass-planner.tsx:210-212`).
- `[S]` Refusal banner renders the named policy/reason (`tillageSystem`, `reason`) and next window instead of a raw code.

## Exit criteria

- Re-run all 39 prompts; each verdict stays the same or improves, and `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py` regenerates the ledger.
- No machine is named by catalog id, and no shop card shows a number the catalog does not have.
- Every work-order dialog shows the conditions/window gate, the calibration state and a receipt with attributed deltas.
- Structures render storm, flood, freshness and stage fields with units instead of dropping them.
