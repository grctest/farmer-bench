# 16-row planter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-15-planter-16row.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the 16-row plants through the same Guided Plant chore as the 8-row, but scale, the 21-day lead, the T2 gate, coverage forecasting and breakdown exposure have no UI.

## What the prompt asks for

- Make scale tangible: 9 ac/h is a different game from 5 ac/h, with acres per day and window days saved shown.
- Make the 21-day lead and T2 requirement real planning constraints with a delivery tracker.
- Make breakdown exposure visible: a breakdown late in the window strands more acres.
- Keep calibration, tractor matching, seed supply and trafficability as first-class checks.
- Show per-acre economics that justify the bigger machine: cost per acre, window risk, expected return.
- Keep every pass traceable to stands across the full 12.2 m swath.
- Provide a multi-field planting board, coverage forecast, risk card, block wizard, stand check and block-level records.
- Support a skilled operator, a delegated block plan and per-field review in the AI cockpit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plant with the 16-row | yes | yes | no | Same Plant action as every planter (`action-catalog.ts:43-52`); machine is chosen in the form |
| Multi-field block planning | partial | no | no | Plan tray batches chores into one round (`plan-tray.tsx`) but has no field ordering, window or acres math |
| Acres/day and window coverage | no | no | no | Catalog `acres_per_hour` (9) is not in the shop or planner; no window countdown |
| 21-day delivery tracking | no | no | no | Machinery projection has no delivery date (`observation.ts:83`) |
| T2 tier gate explained | no | no | no | Tier is only a catalog field; a `TIER_NOT_QUALIFIED` result would surface as a code |
| Breakdown exposure / stranded acres | no | no | no | Condition is one number in Holdings (`holdings-card.tsx:64`); no risk projection |
| Calibration across all acres | no | partial | no | `calibrate_equipment` exists as a separate tool form |
| Stand check per field / zone | no | no | no | Stage string only (`view-model.ts:72`) |
| Per-acre economics | no | no | no | No cost-per-acre projection |
| Block-level records | partial | partial | no | Local journal and generic records (`records.ts:135`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No scale story.** The dashboard never shows 9 ac/h, acres per day, or days of window saved versus the 8-row; the two machines look identical in every screen.
- **No delivery tracker.** The 21-day lead is a catalog value with no countdown or expected date.
- **No T2 explanation.** The gate is enforced in the engine (`machineTierAllowedFor`) but the UI neither shows the tier nor says what unlocks it.
- **No coverage or risk forecast.** There is no "on pace / behind / ahead" verdict and no stranded-acres estimate when condition is low.
- **Block planning is a flat plan tray.** Entries are independent chores; there is no field list with acres, window days and trafficability, no drag order and no per-field split preview.
- **The wizard is identical to the 8-row.** No block total, no per-field split, no risk note.
- **Stand inspection is absent.** The swath-wide stand and per-zone map have no representation.
- **AI review is absent.** A delegated block cannot be reviewed per field from the cockpit.

## Proposed UX

- **Multi-field planting board** (Guided, when more acres are ready than the window covers): ready fields with acres, window days left, trafficability, and a "plant next" order the player can reorder.
- **Coverage forecast** strip: acres/day at 9 ac/h adjusted by condition and weather versus remaining acres and window days, with a word verdict "on pace / behind / ahead".
- **Risk card:** "Breakdown risk: elevated - condition 52, service due in 6 h. A 4-day repair now would strand ~36 ac."
- **Block Planting Wizard:** the 8-row controls plus a block total and per-field split preview.
- **Stand check:** per-field emerged population across the swath, with a zone map for headland versus middle.
- **Shop compare card:** new / used / lease, 21-day lead, T2 badge, 150 hp, 12.2 m, 9 ac/h.
- **Primary flow:** queue shows several ready fields -> board forecasts coverage -> select a block -> checklist -> preview with window days consumed -> run -> per-field stand checks.

## Data and server needs

- Add delivery date, tier, attached tractor, installed options and calibration to the machinery projection (`observation.ts:83`).
- Promote planting window and trafficability for every field into the fields projection.
- Surface catalog specs (hp, width, ac/h, lead time) in the shop card; they are available via `get_machinery_status` but not in `TurnContext`.
- Add a typed block preview: per-field acres, seed, hours, diesel, cost, expected stand, window days consumed and breakdown-exposure note.
- Record stand outcomes per field and zone, or expose the field's stand data from the observation (already computed) in the UI projection.

## Accessibility

- The block board reorders with move-up/down buttons; the wizard's primary action is one button after the preview.
- The coverage verdict uses words plus icons, not colour alone.
- Reduced motion disables map sweep and chart tweening.
- Long block tables are real tables with sticky headers and readable row heights.
- Units are always shown (ac, ac/h, hp, m, days); money uses thousands separators.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The 21-day lead is visible before purchase and tracked after.
- [ ] The coverage forecast shows whether the player is on pace for the window.
- [ ] A mid-window breakdown shows stranded acres and at least one recovery path.
- [ ] T2 gating is explained in plain language.
- [ ] Stands are inspectable per field and per zone after planting.
- [ ] The preview always shows seed, hours, diesel, cost and expected stand.
- [ ] Retrying a rejected pass does not double-plant or double-charge.

## Core dependencies (out of scope)

- The exact emergence, population-error, compaction and crop-yield math are engine-owned.
- Working width, field capacity, horsepower requirement and T2 gating come from the catalog and engine; the UI must not invent or silently round them.
- Calibration kinds and intervals are engine-owned; hide controls that are not live.
- Repair quotes, downtime, contractor rates and auction economics are engine numbers.
