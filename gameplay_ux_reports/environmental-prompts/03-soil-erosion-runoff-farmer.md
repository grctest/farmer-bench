# Soil erosion, runoff and the neighbour - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/03-soil-erosion-runoff-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field observation already publishes soil lost, phosphorus and potassium runoff and waterway condition, and the engine exposes slope and cover through `get_erosion_status`, but nothing in Guided Farm reads any of those numbers: there is no Erosion tab, no storm loss card, no tillage-cover preview, no water-quality complaint the player can answer, and no stewardship ledger in the recap.

## What the prompt asks for

- An Erosion tab on the Field desk: slope, cover, drainage and the last storm's soil and P/K loss per field.
- A tillage or cover picker that previews the erosion and runoff it prevents or invites, with residue cover, cost and work window.
- A storm loss card attributing soil kg/ha and P/K runoff to the field and the receiving waterway.
- A neighbour water-quality complaint as a real inbox item with its standing consequence and a reply or remediation path.
- A soil report: topsoil depth, nutrient pools and erosion history.
- A season ledger comparing soil kept versus lost, nutrients kept, cover cost and standing.
- Brief Manual field-status, soil-report and tillage forms with field pickers and residue cover in percent.
- AI cockpit calls with state deltas and rejected calls with their codes.
- Never hide nutrient loss behind a yield number, the waterway identity, or the standing delta.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Slope, cover and drainage exposure | no | partial | no | Slope and cover are computed inside the field projection but only used for runoff (`src/farmbench/engine/observe-views.ts:3609-3628`); `get_erosion_status` returns both (`src/farmbench/tools/registry/observability.ts:2554-2555`) and is uncurated; drainage appears on the Water desk (`components/game/water-desk.tsx:1770-1907`) |
| Storm soil and P/K loss | no | partial | no | `soilLostKgHa`, `standSoilLostKgHa`, `fieldErosionLossKgHa`, `runoffPKgHa` and `runoffKKgHa` are projected (`observe-views.ts:3593-3608,3625-3628`); a search of `src/_astro/src` finds no reader of any of them, so only a generic tool result can show them |
| Waterway receiving the loss | no | partial | no | `waterwayConditionPct` is projected (`observe-views.ts:3641-3643`) and unread; the engine has no waterway identity at all - `FieldDrainage` carries only `waterwayFraction` and `waterwayCondition` (`src/farmbench/engine/tile-drainage.ts:28-67`) |
| Tillage and cover preview | partial | partial | no | `Set tillage system` is a curated chore (`src/_astro/src/game/action-catalog.ts:353-361`) calling `set_tillage_system` (`src/farmbench/tools/registry/field-work.ts:1690-1725`); the policy table has residue retention and erosion multipliers (`src/farmbench/engine/tillage-policy.ts:23-60`) but the generic form shows none of the delta |
| Neighbour complaint with standing | partial | partial | no | The Neighbours desk counts complaint records and prints a hint (`components/game/neighbours-desk.tsx:84-149,243-270`); the engine publishes `complaintChain` and the standing block (`src/farmbench/engine/community.ts:1216-1310`); `respond_to_complaint` exists (`tools/registry/community.ts:1748`) and is not curated |
| Soil report and erosion history | partial | partial | no | Field records and live scalars show pools; `get_soil_report` returns soil-test history (`tools/registry/observe.ts:904`) but no erosion event history reaches the client |
| Season soil-kept ledger | no | no | no | The recap has summary, weather, inputs, spatial, money, score and decisions (`src/_astro/src/game/season-recap.ts:761-772`) and no soil ledger |
| Empty state | no | n/a | n/a | No erosion surface owns one |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **The erosion numbers have no home.** They are in the field object but match no hint group, stress chip or desk, and the Field desk's live-status list caps at 20 scalars (`src/_astro/src/game/record-context.ts:8,53-62`), so they are usually truncated away.
- **Slope and cover are invisible even though the server knows them.** A student cannot see why one field erodes more than another; the values exist at `soil.ts:1369-1388` and in the tool.
- **Tillage is a blind choice.** The five systems are a flat form with no residue left, no erosion trend, no fuel and no cost comparison, though the policy table holds all of it.
- **Storm loss is not an event.** Nothing groups the rain, the field, the kg/ha and the P/K into one card, and nothing names what received them.
- **The complaint is a number, not a story.** The neighbour, the waterway, the storm and the field that fed it are not joined, and the reply tool is buried.
- **The externality has no visible price.** Erosion debits the soil and settled yield (`src/farmbench/engine/agronomy.ts:1486-1512`) and the harvest explain has a soil-grading limiter (`observe-views.ts:3234-3238`), but the UI never connects the storm to either.
- **The recap teaches no stewardship.** Cover cost versus erosion cost is never compared.
- **No empty state** explains which fields are at risk before the first storm.

## Proposed UX

- **Erosion tab in the Field desk**, one screen of cards beside the record list: an erosion card with a slope badge (`4.2% slope`), a cover ring (`Cover 62%`), and two tabular readouts - `Soil lost 1.8 t/ha · season` and `P 2.1 · K 8.4 kg/ha · last storm` - each tagged `last storm` or `season-to-date`.
- **Why this field?** expander on the erosion card: the slope, cover and rain inputs the engine estimate used, with the words `engine estimate`, so the number never looks measured.
- **Tillage picker** inside the tab as policy cards: residue left, erosion trend arrow with a word (`falling`), fuel and cost, and the work window. The selected card previews `vs current: erosion ×0.25 · residue 90% vs 50%` from the published table before the order opens.
- **Storm loss card in the journal** after a heavy-rain day: `Storm 31 mm on Riverbend: 1.8 t/ha soil, 2.1 kg/ha P to the waterway (condition 78%)` plus a `Where it went` line linking to the Water desk drainage record. Until the engine names the waterway, the card says `receiving waterway not named by the engine` rather than inventing one.
- **Complaint inbox item** on the Neighbours desk with neighbour name, the complaint kind in plain words, the standing at stake, and two verbs - `Reply and remediate` or `Dispute`. The reply dialog previews the standing effect before confirming.
- **Soil report drawer** on the field card: topsoil depth, P/K pools labelled `in the soil`, runoff labelled `leaving the field`, and a small event list (day, mm, t/ha, P/K).
- **Season ledger** in the recap: soil kept versus lost, P/K kept, cover and tillage cost, and complaint standing - one compact table, not a spreadsheet.
- **Empty state:** `No erosion events yet. Sloped fields with low cover are the ones to watch.` with a link to the first field's erosion card.
- **Primary flow:** open the Field desk -> Erosion tab -> read slope, cover and the last storm -> open the tillage picker -> preview the erosion delta -> confirm -> next storm posts a smaller loss -> answer the neighbour if a complaint opens -> read the ledger in the recap.

## Data and server needs

- Publish `slopePct` and `coverPct` in the field projection; both are already computed (`observe-views.ts:3609-3628`, `soil.ts:1369-1388`) and returned by the tool (`observability.ts:2554-2555`).
- Add a bounded `erosion` sub-object per field: `lastStormMm`, `lastStormSoilKgHa`, `lastStormPKgHa`, `seasonSoilLostKgHa`, `seasonPKgHa`, `waterwayConditionPct`. The engine values exist; the projection is the work.
- Extend `DeskViews.community` (`src/_elysia/app/src/protocol.ts:2360-2368`) with the published complaint chain, standing band and open complaints (neighbour, kind, waterway, standing delta) from `communityObservationBlock` (`community.ts:1285-1308`).
- Curate `get_erosion_status` and `respond_to_complaint` as read/action chores, or add typed `desks.erosion` and `desks.complaints` so Guided Farm never needs the raw tool.
- Add a `tillagePreview` to the `set_tillage_system` dry-run details (erosion multiplier, residue retention, fuel multiplier) so the picker quotes the engine instead of reimplementing `TILLAGE_POLICIES`.
- Keep `redactSeeds` unchanged; erosion and standing values are not seeds.

## Accessibility

- Keyboard path: Field desk -> Erosion tab -> field -> tillage card -> preview -> confirm, with focus returning to the field card.
- Slope and cover use text and shape as well as colour; the trend carries an arrow and the word `rising` or `falling`.
- Soil loss in `t/ha` (falling back to `kg/ha` below one tonne) with a unit toggle that remembers the choice; nutrient figures always name the element.
- Reduced motion: the storm card's soil bar is static; no particle animation carries meaning.
- Plain copy: `residue cover` is "the crop leftovers shielding the soil", `runoff` is "water that leaves the field carrying soil", `waterway` is "the ditch or creek that receives it".

## Player mental model and learnability

- **Prerequisites:** soil can wash away, slopes shed water, and nutrients travel with sediment.
- **Likely misconception:** erosion is a cosmetic environmental score. The card ties lost soil and P/K to the pool and to the complaint's standing, so the externality has a price.
- **First success:** seeing a post-storm loss on a low-cover field and watching it fall after a tillage change.
- **Teaching order:** slope and cover -> storm loss -> waterway -> nutrient debit -> complaint -> cover economics in the recap.
- **Safe practice:** Practice mode; a complaint can be answered before it escalates, and tillage changes are previewed and cancelable.

## Usability risks

- **The player blames rain alone** - prevention: the storm card separates rain from cover and slope and shows the same storm on two fields with different cover; recovery: the history lists each event with the cover at the time.
- **A complaint feels like a random fine** - prevention: the inbox names the waterway, storm and field; recovery: the reply dialog shows how remediation changes the outcome.
- **Nutrient loss is confused with fertilizer applied** - prevention: pools are labelled `in the soil`, runoff `leaving the field`, with separate units; recovery: the season ledger reconciles both.
- **A missing runoff figure is read as no runoff** - prevention: `runoff detail not published` sits beside the kept soil-loss figure; recovery: the soil report shows what was recorded.
- **A disabled tillage policy has no reason** - prevention: a wet-blocked policy stays listed with `too wet for this implement - next workable day Tuesday`; recovery: the picker offers to reschedule it.
- **Trust risk:** the erosion figure can look exact when it is a model - prevention: label it `engine estimate` and show the slope, cover and rain inputs; recovery: the tool's own inputs are inspectable.

## Emotional experience and pacing

- **Before:** custodial pride - this is good ground and the player wants to keep it.
- **During:** a sting at the storm card, then agency while choosing cover or answering the neighbour.
- **After:** satisfaction when the next storm's loss is smaller, or resolve when the complaint still lands.
- **Peak and ending:** the peak is the first storm after a cover change showing less loss; the ending is the recap's soil-kept ledger. Remove shame: the complaint invites a response, it does not punish without a path.

## Juice and feedback moments

- **Storm loss posts** (level 2): the erosion card's soil bar drops by the settled amount and the waterway line lights once; reduced motion: final bar and a text delta; sound: a brief rain swell, opt-in.
- **Cover change settles** (level 2): the cover ring fills to the new percent and the trend arrow flips; reduced motion: final ring and arrow; sound: none.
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
- [ ] A storm visibly removes soil and P/K, attributed to the field and the receiving waterway (or an honest "not named").
- [ ] A water-quality complaint shows its standing consequence and a way to answer it.
- [ ] Lost topsoil and nutrients appear in the soil report and are reconciled in the recap.
- [ ] Any erosion or runoff value the engine does not publish shows an honest unavailable state.
- [ ] No raw tool name, JSON or field id appears on the erosion card, tillage picker or complaint inbox; fields are named.
- [ ] Every erosion figure carries its unit, an `engine estimate` tag where modelled, and the inputs it used.
- [ ] The tillage picker shows cover before/after, cost and window before Confirm, and ends in a receipt.
- [ ] A disabled policy states its reason and next workable day; Escape closes the picker with focus back on the erosion card.
- [ ] A test names the behaviour: a storm posts soil and P/K loss attributed to field and waterway, and a cover change lowers the next storm's loss.

## Core dependencies (out of scope)

- Erosion loss, P/K runoff, slope and cover fractions, waterway sediment and the complaint record are engine systems (`agronomy.ts:1486-1512`, `soil.ts:1369-1388`); the UI displays their values and never recomputes them.
- Receiving-waterway identity does not exist in `FieldDrainage` (`tile-drainage.ts:28-67`); naming it is an engine/field-identity addition.
- Community standing effects of a complaint response are engine authority (`community.ts:187-200`).
- Yield and settlement debits from lost topsoil and nutrients remain engine authority.
