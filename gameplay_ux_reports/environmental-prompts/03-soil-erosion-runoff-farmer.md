# Soil erosion, runoff and the neighbour - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/03-soil-erosion-runoff-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - soil loss, P/K runoff, residue and waterway condition are projected per field, and the `get_erosion_status` tool returns slope and cover, but Guided Farm has no Erosion card or tab, no tillage-cover preview, no storm attribution, and a water-quality complaint arrives as an anonymous count that the Neighbours desk cannot answer.

## What the prompt asks for

- An Erosion tab on the Field desk: slope, cover, drainage and the last storm's soil and P/K loss per field.
- A tillage or cover picker that previews the erosion and runoff it prevents or invites, with cost and work window.
- A storm loss card that attributes soil kg/ha and P/K runoff to the field and the receiving waterway.
- A neighbour water-quality complaint as a real inbox item with its standing consequence and a reply or remediation path.
- A soil report: topsoil depth, nutrient pools, erosion history.
- A season ledger comparing soil kept versus lost, nutrients kept, cover cost and standing.
- Brief Manual field-status, soil-report and tillage forms with field pickers and residue cover percent.
- AI cockpit calls with state deltas and rejected calls with codes.
- Never hide nutrient loss behind a yield number, the waterway identity, or the standing delta.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Slope, cover and drainage exposure | no | partial | no | The field projection publishes `soilClass`, `residueKgHa` and waterway/tile fields (`observe-views.ts:2834-2836,2877-2878,3006-3021`); slope and cover are computed for runoff (`observe-views.ts:2988-3003`) but not returned. Only `get_erosion_status` exposes `slopePct` and `coverPct` (`observability.ts:2524-2575`) |
| Storm soil and P/K loss | partial | partial | no | `soilLostKgHa`, `standSoilLostKgHa`, `fieldErosionLossKgHa`, `runoffPKgHa`, `runoffKKgHa` are projected (`observe-views.ts:2958-2972,2988-3005`); no hint group or stress chip reads them (`field-desk.tsx:80-96,216-227`, `crop-plan.ts:71-174`), so they surface only in the capped Live-status scalar list |
| Waterway receiving the loss | partial | partial | no | `waterwayConditionPct` is projected (`observe-views.ts:3019-3021`); the waterway identity appears only inside the uncurated `get_erosion_status` output |
| Tillage/cover preview | partial | partial | no | `Set tillage system` is a curated chore (`action-catalog.ts:190-195`) calling `set_tillage_system` (`field-work.ts:1692-1739`); the policy table carries `erosionMultiplier` and `residueRetention` (`tillage-policy.ts:23-64`) but the form's generic preview never shows the delta |
| Neighbour complaint with standing | partial | partial | no | `NeighboursDesk` counts complaint records and prints a hint (`neighbours-desk.tsx:82-144,238-265`); the engine's `complaintChain` and standing band are published (`community.ts:1285-1311`) but `DeskViews.community` only types reputation, regulator standing and co-op (`protocol.ts:937-941`); `respond_to_complaint` exists (`community.ts:1748`) and is not curated (`action-catalog.ts`) |
| Soil report and erosion history | partial | partial | no | Field records and live scalars show pools; no history of erosion events exists in `TurnContext` |
| Season soil-kept ledger | no | no | no | `buildSeasonRecap` has no soil or environment section (`season-recap.ts:295-303`) |
| Empty state | no | n/a | n/a | No erosion surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The erosion numbers have no home.** `soilLostKgHa` and `runoffPKgHa` are in the field object but match no hint pattern and no stress chip, and the Field desk's Live status caps at 20 scalars (`record-context.ts:8,53-62`), so they are usually truncated away.
- **Slope and cover are invisible even though the server computes them.** The player cannot see why one field erodes more than another.
- **Tillage is a blind choice.** The picker shows `Conventional / Reduced / Strip / No-till / Ridge` as a flat action, with no residue left, no erosion trend and no cost comparison; `tillage-policy.ts` already holds those multipliers.
- **Storm loss is not an event.** Nothing groups the rain, the field, the kg/ha and the P/K into one card, and nothing names the waterway.
- **The complaint is a number, not a story.** The Neighbours desk shows a complaint count; the neighbour, waterway, storm and field that fed it are not joined, and the reply tool is buried in More tools.
- **The recap has no stewardship ledger,** so cover cost versus erosion cost is never compared.
- **No empty state** explains which fields are at risk before the first storm.

## Proposed UX

- **Erosion tab in the Field desk detail** beside the existing record list: an erosion card with a slope badge (`4.2% slope, southeast`), a cover ring (`Cover 62%`), and two tabular readouts - `Soil lost 1.8 t/ha · season` and `P 2.1 · K 8.4 kg/ha · last storm` - each tagged `last storm` or `season-to-date`. A `Why this field?` expander shows the slope, cover and rain inputs the estimate used.
- **Tillage picker** as policy cards inside the same tab: residue left, erosion trend arrow with a word (`falling`), fuel and cost, work window. The selected card previews `vs current: erosion ×0.25, residue 90% vs 50%` from the published policy table before the order is opened.
- **Storm loss card** in the journal after a heavy-rain day: `Storm 31 mm on Riverbend: 1.8 t/ha soil, 2.1 kg/ha P to Mill Creek` with a `Where it went` line linking to the Water desk's drainage record. The waterway name and the field are always present.
- **Complaint inbox item** with neighbour name, waterway, complaint kind in plain words, standing at stake, and two verbs - `Reply and remediate` or `Dispute`. The reply dialog previews the standing effect before confirming.
- **Soil report drawer** on the field card: topsoil depth, P/K pools labelled `in the soil`, runoff labelled `leaving the field`, and a small event list (day, mm, t/ha, waterway).
- **Season ledger** in the recap: soil kept versus lost, P/K kept, cover and tillage cost, and complaint standing - one compact table, not a spreadsheet.
- **Empty state:** `No erosion events yet. Sloped fields with low cover are the ones to watch.` with a link to the first field's erosion card.

## Data and server needs

- Publish `slopePct` and `coverPct` in the field projection; both are already computed at `observe-views.ts:2989-3003`, and the tool computes the same values at `observability.ts:2534-2560`.
- Add a bounded `erosion` sub-object per field: `lastStormMm`, `lastStormSoilKgHa`, `lastStormPKgHa`, `waterwayId`, `waterwayConditionPct`, `seasonSoilLostKgHa`, `seasonPKgHa`. The engine values exist; the projection is the work.
- Extend `DeskViews.community` (`protocol.ts:937-941`) with the published `complaintChain`, standing band and average standing from `communityObservationBlock` (`community.ts:1285-1311`), and project open complaints with neighbour id, kind, waterway and standing delta.
- Curate `get_erosion_status` and `respond_to_complaint` as read/action chores, or add a typed `desks.erosion` and `desks.complaints` so Guided Farm never needs the raw tool.
- Add a `tillagePreview` to the dry-run details for `set_tillage_system` (erosion multiplier, residue retention, fuel multiplier) so the picker can quote the engine instead of reimplementing `TILLAGE_POLICIES`.
- Keep `redactSeeds` unchanged (`observation.ts:69`).

## Accessibility

- Keyboard path: Field desk -> Erosion tab -> field -> tillage card -> preview -> confirm, with focus returning to the field card.
- Slope and cover use text and shape as well as colour; the trend carries an arrow and the word `rising` or `falling`.
- Soil loss in `t/ha` (falling back to `kg/ha` when below one tonne) with a unit toggle that remembers the choice; nutrient figures always name the element.
- Reduced motion: the storm card's soil bar is static; no particle animation is required for meaning.
- Plain copy: `residue cover` = "the crop leftovers shielding the soil", `runoff` = "water that leaves the field carrying soil", `waterway` = "the ditch or creek that receives it".

## Player mental model and learnability

- **Prerequisites:** soil can wash away, slopes shed water, and nutrients travel with sediment.
- **Likely misconception:** erosion is a cosmetic environmental score. The card ties the lost soil and P/K to the pool and to the complaint's standing, so the externality has a price.
- **First success:** seeing a post-storm loss on a low-cover field and watching it fall after a tillage change.
- **Teaching order:** slope and cover -> storm loss -> waterway -> nutrient debit -> complaint -> cover economics in the recap.
- **Safe practice:** Practice mode; a complaint can be answered before it escalates, and tillage changes are previewed and cancelable.

## Usability risks

- **The player blames rain alone** - prevention: the storm card separates rain from cover and slope and shows two fields under one storm; recovery: the field history lists each event with the cover at the time.
- **A complaint feels like a random fine** - prevention: the inbox names the waterway, the storm and the field; recovery: the reply dialog shows how remediation changes the outcome.
- **Nutrient loss is confused with fertilizer applied** - prevention: pools are labelled `in the soil`, runoff `leaving the field`, with separate units; recovery: the season ledger reconciles both.
- **Trust risk:** the erosion number can look exact when it is a model - prevention: label it `engine estimate` and show the slope, cover and rain inputs; recovery: the tool's own inputs are inspectable.

## Emotional experience and pacing

- **Before:** custodial pride - this is good ground and the player wants to keep it.
- **During:** a sting at the storm card, then agency while choosing cover or answering the neighbour.
- **After:** satisfaction when the next storm's loss is smaller, or resolve when the complaint still lands.
- **Peak and ending:** the peak is the first storm after a cover change showing less loss; the ending is the recap's soil-kept ledger. Remove shame: the complaint should invite a response, not punish without a path.

## Juice and feedback moments

- **Storm loss posts** (level 2): the erosion card's soil bar drops by the settled amount and the waterway line lights once; reduced motion: final bar and text delta; sound: a brief rain swell, opt-in.
- **Tillage change settles** (level 2): the cover ring fills to the new percent and the trend arrow flips; reduced motion: final ring and arrow; sound: none.
- **Complaint resolved** (level 3, milestone): the inbox item folds into a resolved stamp and the standing meter settles; reduced motion: static stamp and final meter; sound: one warm note, opt-in.

## Open questions

- Should the neighbour be a recurring named character or an anonymous waterway notice?
- Is `t/ha` the right unit for students, or would a more tangible unit teach the scale before switching to metric?
- How visible should the profit cost of conservation be before the recap without turning the field into a spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field's erosion card shows slope, cover and drainage before the first storm.
- [ ] A storm visibly removes soil and P/K, attributed to the field and the receiving waterway.
- [ ] A water-quality complaint shows its standing consequence and a way to answer it.
- [ ] Lost topsoil and nutrients appear in the soil report and are reconciled in the recap.
- [ ] Any erosion or runoff value the engine does not publish shows an honest unavailable state.

## Core dependencies (out of scope)

- Erosion loss, P/K runoff, slope and cover fractions, waterway sediment and the complaint record are engine systems; the UI displays their values and never recomputes them.
- Community standing effects of a complaint response are engine authority.
- Yield and settlement debits from lost topsoil and nutrients remain engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The erosion numbers have no home.** `soilLostKgHa` and `runoffPKgHa` are in the field object but match no hint pattern and no stress chip, and the Field desk's Live status caps at 20 scalars (`record-context.ts:8,53-62`), so they are usually truncated away.
  - **Slope and cover are invisible even though the server computes them.** The player cannot see why one field erodes more than another.
  - **Tillage is a blind choice.** The picker shows `Conventional / Reduced / Strip / No-till / Ridge` as a flat action, with no residue left, no erosion trend and no cost comparison; `tillage-policy.ts` already holds those multipliers.
  - **Storm loss is not an event.** Nothing groups the rain, the field, the kg/ha and the P/K into one card, and nothing names the waterway.
  - **The complaint is a number, not a story.** The Neighbours desk shows a complaint count; the neighbour, waterway, storm and field that fed it are not joined, and the reply tool is buried in More tools.
  - **The recap has no stewardship ledger,** so cover cost versus erosion cost is never compared.
  - **No empty state** explains which fields are at risk before the first storm.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
