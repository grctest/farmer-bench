# Zone-observability-settlement farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/10-zone-observability-settlement-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Zone board publishes per-zone stage, GDD, status and an idempotent "committed" stamp derived from the engine's `committedZones` bits, and says in plain words that a repeat pass cannot double-apply (`src/_astro/src/components/game/field-desk.tsx:511-640`, `835-841`, `967-970`). Plain-language zone errors exist (`src/_astro/src/game/language.ts:1052-1057`). There is, however, no fanout plan, no "Plant all zones"/"Harvest all zones" verb, no mixed-field notice, no per-zone settlement receipt and no plan filter. The player can see that a zone committed; they cannot ask the farm to walk the patchwork and be told what it skipped.

## What the prompt asks for

- Each zone's acres, crop, stage and state visible before the player acts.
- Plant and harvest plans enumerating all zones with no omission and no duplicate.
- A skipped or different-crop zone producing a visible notice, not a silent skip.
- Each intended zone planted exactly once, advanced once per tick and settling one harvest.
- A repeated settlement showing the existing receipt instead of counting again.
- A season report showing every planted zone settling exactly once.
- A field card zone list with crop chips and "Plant all zones"/"Harvest all zones" verbs.
- A fanout plan dialog with one row per zone (action or skip reason) and a filter with counts.
- A seed picker with crop, stock and units applied to every planted zone.
- Per-zone settlement receipts with amount, quality and a settle-once id, plus a double-settle guard.
- An in-dialog receipt with "Do the skipped zones" and "Close", not a toast.
- Keyboard navigation, icon-plus-word states, 360 px stacking and axe-clean dialog.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone list with stage/state | yes | yes | no | `src/_astro/src/components/game/field-desk.tsx:754-857` (stage, GDD, status, quality) |
| Crop per zone | no | no | no | `ZoneRow` has `standStage` and `status` but no crop field (`field-desk.tsx:511-537`); crop chips are absent |
| Committed / settle-once stamp | yes | no | no | `field-desk.tsx:585-591`, `837-841`; engine bits at `src/_elysia/app/src/protocol.ts:4655-4656`; copy at `967-970` |
| Per-zone quality and nutrient | yes | yes | no | `field-desk.tsx:843-852`; source `src/_elysia/app/src/protocol.ts:4135-4136`, `4159-4160` |
| Zone strips / cells per zone | yes | partial | no | `field-desk.tsx:811-826`, `868-955` |
| Fanout plan (one row per zone) | no | no | no | No fanout component; tool buttons are generic (`src/_astro/src/components/game/grid-telemetry.tsx:1068-1083`) |
| "Plant all zones"/"Harvest all zones" verb | no | no | no | No such control in `action-catalog.ts` or the field card |
| Mixed-field / skip notice | no | no | no | No skip list exists; `MIXED_FIELD_USE_ZONE_TOOL` is only a code string in `src/_astro/src/game/language.ts:752` context |
| Seed picker with stock and units | no | no | no | `src/_astro/src/game/entity-choices.ts:39-110` has no seed source |
| Plan filter with counts | no | no | no | The zone table has no filter control (`field-desk.tsx:754-857`) |
| Per-zone settlement receipt with id | no | no | no | The receipt stage is generic (`src/_astro/src/components/game/action-dialog.tsx:984-1012`) and does not carry zone receipts |
| Double-settle guard | partial | no | no | Committed badge and idempotency copy (`field-desk.tsx:837-841`, `967-970`) but no "already settled today → existing receipt" action |
| Plain zone errors | yes | no | no | `src/_astro/src/game/language.ts:1052-1057` (complete, failed, not found, not mature, PHI) |
| Evidence rows for lifecycle | partial | no | no | `src/_astro/src/game/season-recap.ts:743-759` has Zone strips; no plan coverage, plant/advance/harvest or settlement rows |

## Gaps

- **No fanout verb or plan.** The field card exposes a zone table and tool buttons (`field-desk.tsx:726-979`, `grid-telemetry.tsx:1068-1083`), but no "Plant all zones"/"Harvest all zones" action and no plan enumerating zones with skip reasons.
- **No crop per zone.** `ZoneRow` carries stage and status, not crop (`field-desk.tsx:511-537`), so a different-crop zone cannot be shown in a plan or notice.
- **Skips would be silent.** There is no skip list or mixed-field notice; the only related code string is a generic guidance message, not a plan row.
- **Commit is not a settlement receipt.** The committed badge proves an engine bit was recorded (`field-desk.tsx:585-591`), but it does not show amount, quality or a settle-once id, and offers no link to an existing receipt.
- **No seed picker.** `entity-choices.ts:39-110` has no seed source, and `action-fields.ts` has no zone fanout seed field.
- **No per-zone receipt in the dialog.** `action-dialog.tsx:984-1012` builds receipts from call details, not from per-zone settlement records.
- **Unavailable zone state is generic.** `field-desk.tsx:843-852` shows "not settled"/"not published", which is honest but does not distinguish "no crop" from "reading missing".
- **Evidence states cannot carry a settle-once verdict.** `season-recap.ts:11-23` reports `reported`/`not reported`; a "planted once, settled once" pass row needs real states.

## Proposed UX

- **Field card zone list:** add a crop chip and state word (planted, ready, fallow, different crop) to each row, reusing the existing table (`field-desk.tsx:754-857`). Keep the committed badge (`837-841`) but make it open a receipt.
- **Fanout verbs:** "Plant all zones" and "Harvest all zones" beside the zone list, disabled with a visible reason when no zone is actionable. No new desk — open the existing action dialog shell (`src/_astro/src/components/game/action-dialog.tsx:1061-1129`).
- **Fanout plan:** one row per zone — "will plant", "skip: already planted", "skip: different crop", "skip: still growing" — with a filter select ("All", "Will act", "Skipped") whose counts are always visible. Footer totals zones, seed units and crew cost, and repeats every skip reason before Confirm.
- **Seed picker:** a source of seeds with crop, on-hand stock and units, applied to every planted zone; build it on the schema-driven form and curated field metadata (`src/_astro/src/game/action-fields.ts:22-27`).
- **Mixed-field notice:** "2 zones were skipped: B is already planted; D has a different crop." shown before confirm and kept after, with an action to work the skipped zones.
- **Per-zone receipts:** each row shows amount with units, quality and "settled once, receipt #… on day 88"; a repeat action shows the existing receipt instead of a second count.
- **In-dialog receipt:** keep per-zone receipts and the mixed-field notice in place with "Do the skipped zones" and "Close" — no toast.
- **Plan preflight:** before Confirm, the dialog states what the plan will not do — "This plan will not touch B (already planted) or D (different crop)" — and keeps that sentence after the fanout as the mixed-field notice. The skip reasons are the same strings in both places, so a player never has to reconcile two explanations.
- **Settle-once states:** each zone row is `will act`, `acted — receipt #…`, `skipped — reason`, or `already settled today — open receipt`. The last state is a link, not a dead badge; it opens the existing receipt instead of running the tool again. This is the player-facing form of the engine's idempotent commit bit (`field-desk.tsx:837-841`).
- **Unavailable crop state:** if a zone's crop or stage is not published, the row says "crop state unavailable — not fallow" and cannot be included in the fanout; the filter counts it separately from acted and skipped zones so it cannot be read as a successful plant.
- **Crew card:** list the zone assignments in plan order with each zone's acres, and state that a crew action touches only its own season's zones. Keep the remainder of an unfinished fanout visible on the field card.
- **Receipt continuation:** "Do the skipped zones" pre-fills a new plan containing only the skipped rows, with their reasons still attached; it never silently re-runs the rows that already received receipts.
- **AI cockpit:** job detail shows the fanout plan, skipped zones and settlement ids, read-only and level 0-1.
- **Evidence card:** add plan coverage, plant, advance, harvest and settlement rows to Spatial evidence (`src/_astro/src/components/game/season-recap.tsx:186-194`) with real pass/fail/unavailable states (`season-recap.ts:11-23`).

## Data and server needs

- Publish per-zone crop and days-in-stage as first-class fields; `ZoneRow` has stage/GDD/status only (`field-desk.tsx:511-537`).
- Publish a fanout plan (or a dry-run preview) enumerating each zone's intended action or skip reason, with totals, before commit.
- Publish per-zone settlement receipts (amount, quality, settle-once id, day) so the dialog can show them; `committedZones` is only a bit list (`protocol.ts:4655-4656`).
- Publish an idempotency response that returns the existing receipt on repeat settlement.
- Publish a seed choice source with crop, stock and units (`entity-choices.ts:39-110`).
- Publish an explicit "reading unavailable" state distinct from fallow/no crop.
- No personal data is involved; ids live in the receipt's detail line with copy.

## Accessibility

- Zone states use an icon and a word, not colour alone; the committed badge is a word already (`field-desk.tsx:837-841`).
- The plan is a table with skip reasons in plain language and a summary line; amounts carry units and tabular figures, matching current table cells (`field-desk.tsx:804-852`).
- Reduced motion: no field-wide sweep; zones update individually, consistent with `src/_astro/src/styles/global.css:216-235`.
- "Fanout" is explained as "do the same job in every zone" on first use, linked from the dialog.
- At 360 px the plan becomes one stacked card per zone with no horizontal overflow; current zone table uses `overflow-auto` (`field-desk.tsx:754`), so the plan needs reflow.
- Axe-clean with the fanout dialog open; each row's accessible name includes zone name, crop and action or skip reason, and plant/harvest buttons are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can hold zones with different crops.
- **Likely misconception:** "Harvest all harvests everything in the field." The plan lists skips and the notice repeats them.
- **First success:** planting every empty zone in one confirmation, with each zone receiving a receipt.
- **Teaching order:** zone list, fanout plan, mixed-field notice, receipt.
- **Safe practice:** a practice field; the plan preview is not a commitment (practice badge at `session-list.tsx:52-56`).

## Usability risks

- **A zone is skipped silently** - prevention: mixed-field notice and plan; recovery: act on the skipped zone from the notice.
- **Settlement double-counts** - prevention: committed badge and idempotent receipt; recovery: show the existing receipt.
- **Trust risk: the total harvest count disagrees with zone receipts** - prevention: totals derived from receipts; recovery: the evidence card reconciles both.
- **A different-crop zone is mistaken for ready** - prevention: crop chip appears in the plan; recovery: filter by ready state.
- **The total includes a skipped zone** - prevention: total is the sum of receipts with the skip list beside it; recovery: the evidence card reconciles both.
- **A settlement id reads as a raw engine id** - prevention: "settled once, receipt #… on day 88"; recovery: the id opens the existing receipt.

## Emotional experience and pacing

- **Before:** pride in a varied field.
- **During:** reviewing the plan and understanding skips; keep the dialog calm (level 1).
- **After:** satisfaction from receipts; mild annoyance at a skip, but with a clear next step.
- **Peak and ending:** the full-field plan executing once is the peak; the ending is a settled field with no double counts. Remove the fear of missing a zone.

## Juice and feedback moments

- **Plan fans out** (level 1): zone rows tick in order; reduced motion: instant; sound: none.
- **Mixed notice** (level 2): skipped zones get an amber chip with a reason; reduced motion: static; sound: one gentle note, opt-in.
- **Settlement receipt** (level 2): each zone's receipt stamps and the total adds up; reduced motion: static; sound: a paper stamp, opt-in.
- **All zones settled** (level 3): a full-field seal; reduced motion: static; sound: a warm chime, opt-in. Earned once per patchwork, not per routine pass.

## Open questions

- Should a mixed field be one action or require per-zone choices?
- How prominent should skip reasons be before they become noise?
- Is a settlement id useful to students, or only to support?
- Can the engine publish a settlement receipt per zone, or will the UI only ever see commit bits?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The fanout plan lists every zone with an action or skip reason before commit.
- [ ] Each planted zone advances exactly once per tick; none double-steps.
- [ ] Each zone settles at most once, and a repeat shows the existing receipt.
- [ ] A skipped zone is visible in the notice and the journal.
- [ ] Zone crop state is shown per zone, not only as a field total.
- [ ] Unavailable zone state is labelled, never shown as fallow.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] The seed is chosen from a picker with crop, stock and units, and the plan filter shows counts for acted and skipped zones.
- [ ] The plan's deal (zones, seed units, crew cost, skip reasons) is visible before Confirm, and the fanout ends in per-zone receipts.
- [ ] No zone id, settlement id or tool name appears as a bare label on the field card; ids live in the receipt's detail line.
- [ ] At 360 px the plan has no horizontal overflow, action buttons are 44 px and axe is clean with the dialog open.
- [ ] A test names the behaviour: harvesting a mixed field settles each ready zone once and a repeat shows the existing receipt.

## Core dependencies (out of scope)

- The zonal crop lifecycle, fanout planning, per-zone settlement and idempotency are engine-owned; the UI displays published plans and receipts.
- Zone geometry and per-zone completion are engine-owned.
- Zones and variable-rate application are not available under Standard; the UI says so rather than offering a disabled verb without a reason.
