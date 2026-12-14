# 16-row planter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-15-planter-16row.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the 16-row plants through the same Guided Plant chore and shares the full machine dossier, but nothing in the UI expresses scale, window coverage, block planning or breakdown exposure; the T2 and 21-day lead story is catalog-only.

## What the prompt asks for

- Make scale tangible: 9 ac/h is a different game from 5 ac/h, with acres per day and window days saved shown.
- Make the 21-day lead and T2 requirement real planning constraints with a clear delivery tracker.
- Make breakdown risk visible: a breakdown late in the window strands more acres.
- Keep calibration, tractor matching, seed supply and trafficability as first-class checks.
- Show per-acre economics that justify the bigger machine: cost per acre, window risk, expected return.
- Keep every pass traceable to stands across the full 12.2 m swath.
- Provide a multi-field planting board, coverage forecast, risk card, block wizard, stand check and block-level records.
- Support a skilled operator, a delegated block plan and per-field review in the AI cockpit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plant with the 16-row | yes | yes | partial | Same Plant action as every planter (`action-catalog.ts:44-51`); the machine is chosen in the form; AI calls in the transcript (`RunDetail.tsx:597-630`) |
| Multi-field block planning | partial | partial | no | The plan tray batches chores into one round with reorder (`plan-tray.tsx:14-122`); no field ordering by window, no per-field split |
| Acres/day and window coverage | no | no | no | `acres_per_hour` 9 is catalog data (`equipment.json:114-140`); no UI computes acres/day or window days left |
| 21-day delivery tracking | partial | partial | no | Delivery `DateWindow` when a machine is on order (`equipment-desk.tsx:901-931`; `machine-dossier.ts:1247-1272`); the shop shows no lead time (`shop-dialog.tsx:124-133`) |
| T2 tier gate explained | partial | partial | no | An unavailable action states `Requires <prerequisite>` (`action-catalog.ts:1236-1244`); tier is a catalog field (`equipment.json:114-116`); no plain-language milestone card |
| Breakdown exposure / stranded acres | partial | partial | no | Condition gauge, service marker and booking board (`equipment-desk.tsx:645-692`, `933-977`, `1145-1191`); no risk projection or stranded-acres estimate |
| Calibration across all acres | partial | partial | no | Calibration board (`equipment-desk.tsx:979-1039`); 12% population error applies to every planted acre when overdue (`calibration.ts:279-294`) |
| Tractor 150 hp match | partial | partial | no | Power check on the Equipment dossier (`equipment-desk.tsx:809-848`); not surfaced in the planting flow |
| Stand check per field / zone | partial | partial | partial | Whole-field emerged/crust/replant card (`field-stand-card.tsx:156-266`); zone-scoped work exists (`field-work.ts:280-281`) but no zone stand map |
| Per-acre economics / 8-row compare | no | no | no | No cost-per-acre or window-days-saved projection anywhere |
| Shop compare (lead, T2, 150 hp, 12.2 m, 9 ac/h) | no | no | no | The equipment tab opens one form (`shop-dialog.tsx:124-133`); specs are catalog-only |
| Block-level records | partial | partial | partial | Browser-local journal (`language.ts:117-153`); generic records (`records.ts:178-232`); no block log |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No scale story.** The dashboard never shows 9 ac/h, acres per day, or window days saved versus the 8-row; the two machines look identical on every screen.
- **No coverage forecast.** Remaining acres, remaining window days and an on-pace/behind/ahead verdict are never computed, even though the catalog carries the capacity (`equipment.json:114-140`).
- **No delivery tracker in the buying flow.** The Equipment delivery window exists after an order (`equipment-desk.tsx:901-931`), but the shop gives no lead-time row and nothing warns that a 21-day lead will eat the window.
- **No T2 explanation.** The gate surfaces as a disabled action with a prerequisite string (`action-catalog.ts:1236-1244`), not a milestone card that says what unlocks T2.
- **No breakdown exposure.** Condition and service are generic machine facts; there is no `a 4-day repair now would strand ~36 ac` projection.
- **Block planning is a flat plan tray.** Entries are independent chores; there is no board of fields with acres, window days and trafficability, no drag order and no per-field split.
- **The wizard is the 8-row wizard.** No block total, no per-field split, no risk note.
- **No per-acre economics.** Cost per acre, window risk and expected return are absent, so the bigger machine cannot be justified in play.
- **Stand inspection is whole-field only.** The swath-wide and headland-versus-middle stand have no representation.
- **AI review is per call, not per block.** A delegated block cannot be reviewed field by field from the cockpit.

## Proposed UX

- **Multi-field planting board** in Guided Farm when ready acres exceed what the window comfortably covers: ready fields with acres, window days left and trafficability, and a `plant next` order the player can reorder.
- **Coverage forecast** strip: acres per day at 9 ac/h adjusted by condition and weather, versus remaining acres and remaining window days, with a word verdict `on pace` / `behind` / `ahead` and its assumptions on the face.
- **Risk card:** `Breakdown risk: elevated - condition 52, service due in 6 h. A 4-day repair now would strand ~36 ac.` with Service first or `continue with contractor` policy.
- **Block Planting Wizard:** the 8-row controls plus a block total and a per-field split preview with seed on hand per field.
- **Stand check:** per-field emerged population across the swath, with a zone table for headland versus middle.
- **Shop compare card:** new / used / lease, 21-day lead, T2 badge, 150 hp, 12.2 m, 9 ac/h, and the 8-row alternative.
- **T2 milestone card:** the requirement in plain words and what unlocks it.
- **Primary flow:** queue shows several ready fields -> board forecasts coverage -> select a block -> checklist -> preview with window days consumed -> run -> per-field stand checks.
- **Labels and modes:** coverage and stranded acres are forecasts marked `est.`; the post-block log shows settled acres/day. Units are ac, ac/h, hp, m, days and currency. The board is `Human + advisor`, the Manual form is `Human`, a delegated block is `Hybrid`, and a model-run block in the AI cockpit is `AI`.

## Data and server needs

- Add delivery date, tier, attached tractor, installed options and calibration to the machinery projection (`observation.ts:886-980`); delivery, calibration and condition already exist, tier and options may not.
- Promote planting window and trafficability for every field into the fields projection (`crops.ts:274-299`; `crop-desk.tsx:970-1074`).
- Surface catalog specs (150 hp, 12.2 m, 9 ac/h, 21-day lead, T2) in the shop compare card; they are catalog values (`equipment.json:114-140`) but not in `TurnContext`.
- Add a typed block preview: per-field acres, seed, hours, diesel, cost, expected stand, window days consumed and a breakdown-exposure note (`protocol.ts:1240-1248`).
- Record stand outcomes per field and zone, and the settled acres/day for the block, so the forecast can be checked afterwards.
- Expose the T2 gate reason and unlock path from the tool prerequisite and catalog rather than a raw code (`action-catalog.ts:1236-1244`).

## Accessibility

- The block board reorders with move-up/down buttons; the wizard's primary action is one button after the preview.
- The coverage verdict uses words plus icons, not colour alone.
- Reduced motion disables map sweep and chart tweening.
- Long block tables are real tables with sticky headers and readable row heights.
- Units are always shown (ac, ac/h, hp, m, days); money uses thousands separators.

## Player mental model and learnability

- **Prerequisites:** the student has planted with the 8-row, or understands window, population, depth and calibration.
- **Likely misconception:** twice the width means twice the safety. At 9 ac/h a breakdown strands more acres, and the 21-day lead can land the planter after the window opens, so coverage and risk must be read before the block.
- **First success:** run a two-field block on pace, with the coverage forecast reading `ahead` and every stand inspectable per zone.
- **Teaching order:** the T2 requirement and lead, the coverage forecast, block ordering, breakdown exposure, then cost per acre.
- **Safe practice:** the block plan preview can be reordered before running, and a rejected pass does not double-plant or double-charge.

## Usability risks

- **Starting the block with the planter near service** - prevention: the breakdown-exposure warning shows condition, service hours and stranded acres; recovery: service first, or set the block policy to `continue with contractor`.
- **Misreading coverage as guaranteed** - prevention: the forecast shows its assumptions (9 ac/h adjusted by condition and weather) and is marked `est.`; recovery: the post-season log shows settled acres/day.
- **Hitting the T2 gate at the shop** - prevention: the shop card explains the requirement instead of disabling silently; recovery: it names what unlocks T2.
- **Losing seed mid-block** - prevention: the block preview shows seed on hand per field; recovery: the current field stops, the queue offers `buy seed`, and the remaining fields wait.
- **Treating 72 ac/day as the same economics as the 8-row (trust)** - prevention: the compare shows cost per acre and window days saved, and every forecast number is `est.` with units ac, ac/h, hp, m, days and currency; mode labels as above. Recovery: the records compare both machines with settled acres, seed and cost.

## Emotional experience and pacing

- **Before:** ambition and pressure - a lot of ground, a closing window.
- **During:** momentum at scale, with an undercurrent of risk.
- **After:** exhale if the block finishes; a clear stranded-acres story if it does not.
- **Peak and ending:** the coverage verdict flipping to `ahead` is the peak; the per-zone stand check is the ending. Remove the panic of a breakdown with no plan.

## Juice and feedback moments

- **Block starts** (level 2): the multi-field board collapses into a running queue and the window countdown ticks; reduced motion: static queue; sound: confirm, opt-in.
- **Coverage verdict flips** (level 2): `behind` to `ahead` with the acres/day figure; reduced motion: instant text; sound: none.
- **Breakdown warning** (level 1): the risk card shows stranded acres in amber; reduced motion: same; sound: none.
- **Stand check per zone** (level 2): the swath map compares headland to middle; reduced motion: table of zone values; sound: none.

## Open questions

- Is the 16-row worth its cost in a normal student season, or only in a bad-weather year?
- Do students plan block order by window days left or by field proximity, and which should the board default to?
- Should a mid-window breakdown default to repair, contractor or abandoning the remaining block?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can plan and run a multi-field block.
- [ ] The 21-day lead is visible before purchase and tracked after.
- [ ] The coverage forecast shows whether the player is on pace for the window.
- [ ] A mid-window breakdown shows stranded acres and at least one recovery path.
- [ ] T2 gating is explained in plain language.
- [ ] Stands are inspectable per field and per zone after planting.
- [ ] The preview always shows seed, hours, diesel, cost and expected stand.
- [ ] Retrying a rejected pass does not double-plant or double-charge.

## Core dependencies (out of scope)

- The exact emergence, population-error, compaction and crop-yield math are engine-owned.
- Working width, field capacity, horsepower requirement and T2 gating come from the catalog and engine; the UI must not invent or round them silently.
- Calibration kinds and intervals are engine-owned; hide controls that are not live.
- Repair quotes, downtime, contractor rates and auction economics are engine numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - **No scale story.** The dashboard never shows 9 ac/h, acres per day, or window days saved versus the 8-row; the two machines look identical on every screen. - still open
  - **No coverage forecast.** Remaining acres, remaining window days and an on-pace/behind/ahead verdict are never computed, even though the catalog carries the capacity (`equipment.json:114-140`). - still open
  - **No delivery tracker in the buying flow.** The Equipment delivery window exists after an order (`equipment-desk.tsx:901-931`), but the shop gives no lead-time row and nothing warns that a 21-day lead will eat the window. - still open
  - **No T2 explanation.** The gate surfaces as a disabled action with a prerequisite string (`action-catalog.ts:1236-1244`), not a milestone card that says what unlocks T2. - still open
  - **No breakdown exposure.** Condition and service are generic machine facts; there is no `a 4-day repair now would strand ~36 ac` projection. - still open
  - **Block planning is a flat plan tray.** Entries are independent chores; there is no board of fields with acres, window days and trafficability, no drag order and no per-field split. - still open
  - **The wizard is the 8-row wizard.** No block total, no per-field split, no risk note. - still open
  - **No per-acre economics.** Cost per acre, window risk and expected return are absent, so the bigger machine cannot be justified in play. - still open
  - **Stand inspection is whole-field only.** The swath-wide and headland-versus-middle stand have no representation. - still open
  - **AI review is per call, not per block.** A delegated block cannot be reviewed field by field from the cockpit. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
