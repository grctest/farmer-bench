# Soil erosion, runoff and the neighbour - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/03-soil-erosion-runoff-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the per-field soil balance now reaches the dashboard as a typed slice (`desks.crop.soilBalance`, `src/_elysia/app/src/protocol.ts:3224-3232`, built at `src/_elysia/app/src/sessions/observation.ts:5376-5377`) and the complaint chain is now rendered in Office > History > Chains (`src/_astro/src/components/game/history-desk.tsx:816-939,1025-1026`), but no `src/_astro/src` file reads `soilBalance`, slope and cover are still computed and dropped inside the field projection (`src/farmbench/engine/observe-views.ts:3585-3605`), and there is still no erosion card, storm card, working tillage picker or complaint inbox: the player can only reach the erosion figures through More tools -> `get_erosion_status` (`src/_astro/src/islands/GameScreen.tsx:842-849`) or a fired erosion alert's tool link (`src/_astro/src/components/game/journal-panel.tsx:741-796`).

## What the prompt asks for

- A per-field erosion card: slope badge, cover ring, soil loss and P/K runoff, each with units and a `last storm` or `season-to-date` tag.
- A tillage/cover picker with policy cards (residue cover, erosion trend, cost, work window), a delta preview against the current policy, and a receipt.
- A storm loss card attributing mm, soil kg/ha, P/K and the receiving waterway, with a `Where it went` line.
- A neighbour water-quality complaint inbox item with neighbour, waterway, plain kind, standing at stake and `Reply and remediate` / `Dispute`.
- A soil report drawer: topsoil depth, P/K pools and an erosion-event sparkline.
- A season recap soil-kept ledger: soil kept vs lost, nutrients kept, cover cost and standing.
- Manual field-status, soil-report and tillage forms with field pickers and residue cover in percent.
- AI cockpit: the field/soil/complaint calls the model made, the state deltas, and rejected calls with their codes.
- Never hide the nutrient loss behind a yield number, the waterway identity or the standing delta.
- Honest unavailable states, `engine estimate` tags with their inputs, units, keyboard/360 px/axe access, and jargon tooltips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Slope, cover and drainage exposure | partial | partial | no | `Field environment` shows drainage retention, ponding and trafficability but not slope or cover (`components/game/field-desk.tsx:1198-1327`); slope/cover are computed for the runoff call and omitted from the projection (`observe-views.ts:3585-3605`); only `get_erosion_status` returns them (`tools/registry/observability.ts:2519-2563`) and it is reachable from More tools (`GameScreen.tsx:842-849`) |
| Soil lost and P/K runoff | partial | partial | no | `FieldSoilBalanceView` is published (`protocol.ts:2703-2715,3224-3232`; `observation.ts:5376-5377`) yet unread in `src/_astro/src`; the field block carries the same keys (`observe-views.ts:3569-3584,3601-3604`) past the 20-metric Live-status cap (`game/record-context.ts:10,57-67`); only the generic tool form shows them |
| Storm attribution (mm, field, waterway) | no | no | no | No per-storm record exists: `erosionLossKgHa` is a recomputed annual rate (`agronomy.ts:1508-1530`) and the stand total accumulates nightly (`agronomy.ts:1989-1994`); the waterway has no identity (`tile-drainage.ts:28-67`) |
| Tillage/cover picker with preview | no | partial | no | The curated `tillage` action declares no extra input (`game/action-catalog.ts:357-365`) and the generated schema has no required key (`action-catalog.ts:1945-1977,2324-2421`); `set_tillage_system` takes free-form `system`/`tillageSystem` (`tools/registry/field-work.ts:1690-1720`) and its dry run echoes only `{fieldId, system}` (1713-1717); `TILLAGE_POLICIES` never leaves the engine (`engine/tillage-policy.ts:19-56`) |
| Complaint inbox with standing and reply | partial | partial | partial | Neighbours desk only counts and hints (`neighbours-desk.tsx:88-154,238-273`); History Chains lists complaint hops with standing delta (`history-desk.tsx:816-939`; `game/chain-plan.ts:502-526`) but has no verb; `respond_to_complaint` is uncurated (`tools/registry/community.ts:1769-1899`); the trace shows only the call name and rejected code (`decision-trace-panel.tsx:326-346`) |
| Soil report: topsoil, pools, erosion history | partial | partial | no | Crop desk shows N/P/K in lb/ac and pH per field (`crop-desk.tsx:921-967`); `get_soil_report` is lab-test history (`tools/registry/observe.ts:902-910`); there is no topsoil-depth field (`state/field-state.ts:31-37,94`) and `fieldHistory` is crop history (`observation.ts:4685-4695`) |
| Season soil-kept ledger | no | no | no | Recap sections stop at score and decisions (`components/game/season-recap.tsx:158-250`); the crops card has no soil kept/lost, cover spend or standing (`game/season-recap.ts:916-963`) |
| Empty state | no | n/a | n/a | No erosion surface owns one; the nearest is the chain map's `No chain yet` (`history-desk.tsx:840-844`) |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **No surface reads the erosion numbers.** `desks.crop.soilBalance` carries `runoffPKgHa`, `runoffKKgHa`, `soilLostKgHa`, `standSoilLostKgHa` and `fieldErosionLossKgHa` (`protocol.ts:2703-2715`), and no file in `src/_astro/src` mentions `soilBalance`; the field block publishes the same keys (`observe-views.ts:3569-3584,3601-3604`) but `liveMetricsFor` stops at 20 metrics (`record-context.ts:10,57-67`), which a planted field's object exceeds before those keys.
- **Slope and cover never leave the engine.** They are computed for the runoff call (`observe-views.ts:3585-3593`; `soil.ts:1373-1391`) and omitted from the returned object; only `get_erosion_status` returns them (`observability.ts:2551-2552`).
- **The curated tillage action cannot set a policy.** `Set tillage system` declares no extra inputs (`action-catalog.ts:357-365`), so `deriveInputs` adds nothing beyond the field target (`action-catalog.ts:1945-1977,2324-2421`). The only policy control in Guided Farm is the specialist form under More tools, where `system` and `tillageSystem` are separate free-text fields (`field-work.ts:1702`; fallback schema in `src/farmbench/tools/input-schema-fallbacks.json`) - exactly the "typed as an id" the prompt forbids.
- **The policy table is invisible.** `TILLAGE_POLICIES` holds the label, erosion and fuel multipliers and residue retention per system (`tillage-policy.ts:19-56`), but `protocol.ts` has no tillage view and no desk slice carries it.
- **The tillage receipt cannot name the change.** `set_tillage_system` returns `{fieldId, system}` (`field-work.ts:1713-1717`) while the outcome banner narrates `tillageSystem` (`outcome-banner.tsx:492-507`, key list 158-172), and the receipt-line filter drops both keys (`settlement-preview.ts:37-48,63`). The banner branch is written for a tillage conflict result, which does return `tillageSystem` (`registry-work-orders.ts:967-977`).
- **No storm is an event.** `erosionLossKgHa` is recomputed every tick as an annual rate (`agronomy.ts:1508-1530`) while the stand loss accumulates nightly (`agronomy.ts:1989-1994`), and `get_erosion_status` adds the two bases (`observability.ts:2540-2552`). Nothing records per-storm mm; the field only has day rain totals (`observe-views.ts:3629-3630`).
- **The waterway has no identity.** `FieldDrainage` carries `waterwayFraction` and `waterwayCondition` only (`tile-drainage.ts:28-67`); `waterwayConditionPct` is projected (`observe-views.ts:3617-3619`) and unread, and the Water desk drainage table shows pore space, ponding, tile, retention, outlet and traffic but no waterway column (`water-desk.tsx:1772-1908`).
- **The complaint is a count, and its standing delta can be wrong.** The Neighbours desk prints a count hint (`neighbours-desk.tsx:88-154,238-273`); the chain recomputes `standingDelta` from the kind and `record?.magnitude ?? 1` (`community.ts:1495`), so a hop with no matching record can show a different debit than the one settled; answered complaints drop out because `COMPLAINT_RESPONDED` is not a complaint notice code (`community.ts:713-722`).
- **The reply has no preview.** `respond_to_complaint` returns `costCents`, `standingDebit` and `standingRestored` only after committing (`community.ts:1836-1896`), and the community domain is not a dry-run domain (`registry.ts:235-247`).
- **Raw tool names and field ids sit in player alerts.** The journal Alerts tab renders `AlertRow` with the raw message and enabling tool (`journal-panel.tsx:741-796`; `game-ui.tsx:64-136`): `get_erosion_status` (`observe-alerts.ts:1258`), `get_drainage_risk` (1237) and `respond_to_complaint` (`community.ts:1760`), the field alerts also opening with the raw field id.
- **The soil report is not the erosion report.** `get_soil_report` is soil-test history (`observe.ts:902-910`); the crop desk shows N/P/K in lb/ac and pH (`crop-desk.tsx:921-967`); there is no topsoil-depth field (`field-state.ts:31-37,94`) and `fieldHistory` is crop history (`observation.ts:4685-4695`).
- **The recap teaches no stewardship.** It ends at score and decisions (`season-recap.tsx:158-250`) and the crops card only counts field history (`season-recap.ts:916-963`): no soil kept/lost, cover spend or standing.
- **No empty state** explains which fields are at risk before the first storm; the nearest is the chain map's `No chain yet` (`history-desk.tsx:840-844`).

## Proposed UX

- **Extend the Field environment board rather than add a tab.** It already reads fields and has an honest not-published row per value (`field-desk.tsx:1198-1327`): add `Slope 4%`, `Cover 62%`, `Soil lost 1.8 t/ha · season estimate`, `P 2.1 / K 8.4 kg/ha · leaving`, `Waterway condition 78%`. Each figure gets an `engine estimate` tag and a `Why this field?` expander listing slope, cover, rain and residue.
- **Tillage picker as cards in the existing action dialog.** Add `extraInputs: ['tillageSystem']` to the `tillage` definition and a select whose options come from a new policy slice; each option reads `No till · residue 90% · erosion ×0.25 · fuel ×0.05`. The preview line reads `vs current: erosion ×1.0 -> ×0.25 (estimate)`, with `No cash cost - the policy is free; the till pass that follows is what costs`.
- **Storm card in the journal, not a new panel.** After a rain day, one line per field with loss: `Storm 31 mm on F-001: 1.8 t/ha soil, 2.1 kg/ha P, 8.4 kg/ha K. Waterway condition 78%. Receiving waterway not named by the engine.` plus `Where it went` linking to the Water desk drainage row. Until the engine records storms, the mm comes from `rainMmLast24h` and the loss is labelled `estimate`.
- **Complaint inbox panel on the Neighbours desk**, reading the same `community.standing.complaintChain` as History (`history-desk.tsx:1026`): neighbour name from the record label, kind in words (`runoff` -> "Runoff from your field"), day, signed standing delta, and two buttons - `Reply and remediate` opening `respond_to_complaint` prefilled with the complaint id, `Dispute` disabled with `No dispute tool is published`. Resolved rows come from `COMPLAINT_RESPONDED` notices.
- **Soil report drawer on the field record:** pools labelled `in the soil` and runoff labelled `leaving the field`, same units, with `Topsoil depth not published by the engine` instead of a blank.
- **Recap `Soil and neighbours` block in the Crops enterprise:** soil lost, P/K runoff, complaints filed/answered and the standing band, each row `not reported` when absent.
- **Empty state:** `No erosion events yet. Sloped fields with low cover are the ones to watch.` linking to the first field's erosion card.
- **Primary flow:** Field desk -> Field environment -> field -> read slope/cover -> Tillage -> pick a policy -> preview the erosion multiplier -> confirm -> next rain posts a smaller loss -> answer a complaint -> recap.

## Data and server needs

- Publish `slopePct` and `coverPct` in the field block; both are already computed (`observe-views.ts:3585-3593`; `soil.ts:1373-1391`).
- Read `desks.crop.soilBalance` (`protocol.ts:3224-3232`) on the client, and add `waterwayConditionPct`, `slopePct` and `coverPct` to `FieldSoilBalanceView` (`protocol.ts:2703-2715`).
- Add a tillage policy slice (id, label, residue retention, erosion multiplier, fuel multiplier, forbidden operations) from `tillage-policy.ts:19-56`, plus the field's current policy (already projected when set, `observe-views.ts:3414-3416`).
- Extend `set_tillage_system`'s dry-run data beyond `{fieldId, system}` (`field-work.ts:1713-1717`) with erosion multiplier before/after, residue retention and an estimated cover. Note the policy changes erosion immediately but residue only over ticks (`tillage-policy.ts:140-164`), so a cover delta must be labelled gradual.
- Add a waterway identity (`waterwayId`, name) to `FieldDrainage` (`tile-drainage.ts:28-67`) or accept an honest `not named` state; today only a condition percent exists.
- Record erosion per storm (day, rain mm, field, soil kg/ha, P/K kg/ha, waterway) or expose a bounded estimate surface; today `erosionLossKgHa` is an annual rate (`agronomy.ts:1508-1530`) and the stand total (`agronomy.ts:1989-1994`) is a different basis.
- Carry the complaint's settled `standingDelta` and its source field/waterway in `complaintChain` instead of recomputing from `magnitude ?? 1` (`community.ts:1495`), and keep answered complaints in the chain (`community.ts:713-722`).
- Add a dry run to `respond_to_complaint` (community is not in `DRY_RUN_DOMAINS`, `registry.ts:235-247`) returning `costCents`, `standingDebit` and `standingRestored`.
- Curate `get_erosion_status`, `get_soil_report` and `respond_to_complaint` as read/action chores, or add typed desks so Guided Farm never requires More tools (`GameScreen.tsx:842-849`).

## Accessibility

- Keyboard path: Field desk -> Field environment -> field row -> Tillage -> policy card -> Review -> Do it, with focus returning to the field row (the focus trap already restores the trigger, `hooks/use-focus-trap.ts:56`; Escape with unsaved input asks before discarding, `action-dialog.tsx:262-271`).
- Slope and cover carry text and shape as well as colour: `4% slope`, a cover ring with `62%`, and a trend arrow plus the words `rising`/`falling`.
- Units: every erosion figure is `kg/ha` (or `t/ha` after a display-only /1000), nutrient figures name P or K, and the unit choice persists - no unit store exists today (`state/ui-state.ts` has no unit preference).
- Reduced motion: `hooks/use-reduced-motion.ts` and the global media query (`styles/global.css:216`) exist; the storm bar is static under them, and sound stays behind `soundStore` (`ui-state.ts:85-86`).
- 360 px: policy cards stack one per row; existing wide tables scroll horizontally inside `overflow-auto` (`field-desk.tsx:754`; `water-desk.tsx:1776`) rather than wrapping, so do not copy that for erosion readouts.
- 44 px targets: current `Button` heights are 24-36 px (`components/ui/button.tsx:21-28`), so the policy cards and confirm need an explicit larger target.
- Plain copy: the glossary has Runoff (`game/glossary.ts:800-807`) and Cover crop (67) but no Waterway, Residue cover or Tillage entry; add one-line terms before tooltips can work.
- Axe: the trend arrow's accessible name must equal the visible word, and the waterway must be a text link, not an icon.

## Player mental model and learnability

- **Prerequisites:** soil washes downhill, slopes shed water faster, nutrients travel with sediment, and a neighbour's standing is a relationship rather than a score.
- **Likely misconception:** that erosion is a cosmetic environmental score, or that a complaint is a random fine. Today the Neighbours desk shows only a count (`neighbours-desk.tsx:134-139`) and the chain is buried in History, so nothing contradicts either belief.
- **First success:** read a low-cover field's post-rain loss, switch the policy to No till, and see the next storm's estimate fall by the published ×0.25 (`tillage-policy.ts:45`).
- **Teaching order:** slope and cover -> storm loss -> waterway condition -> nutrient debit -> the complaint and standing -> conservation economics in the recap.
- **Safe practice:** Practice mode exists as an unranked session flag in Manual (`islands/PlayScreen.tsx:435-438`) but is not offered on the Guided Farm start screen (`start-farm-screen.tsx` has no practice control); the policy is reversible by setting another (`field-work.ts:1690-1720`) and a complaint can be answered before the next storm.

## Usability risks

- **The player opens Tillage and finds nothing to choose** - prevention: require a policy input and render cards; recovery: keep the dialog open with the field selected and list the valid policies when it fails.
- **A typed policy id fails with a bare code** - prevention: never free-text a policy; recovery: echo the typed value and the five valid labels from `isTillageSystem` (`tillage-policy.ts:58-61`).
- **Trust risk: the erosion figure looks settled** - prevention: `engine estimate`, the inputs, and separate `annual rate` from `stand total`; recovery: the `Why` expander shows the exact source keys (`soilLostKgHa`, `standSoilLostKgHa`, `fieldErosionLossKgHa`).
- **A missing runoff figure reads as no runoff** - prevention: `runoff detail not published for this field` beside the kept soil-loss figure; recovery: the soil report history.
- **A complaint feels like a random fine** - prevention: the inbox names neighbour, kind, day and standing delta; recovery: the reply previews cost and standing restored.
- **A disabled option has no reason** - prevention: a wet-blocked till pass shows `too wet`, and there is no next workable day to name because the weather strip says the engine publishes no future-day verdict (`weather-strip.tsx:163-169`); do not fake a wet gate on the policy setter, which has none (`field-work.ts:1690-1720`).

## Emotional experience and pacing

- **Before:** custodial pride - this is good ground and the player wants to keep it; the Field environment board already gives it a home.
- **During:** a sting at the storm line, then agency while choosing cover or answering the neighbour.
- **After:** satisfaction when the next storm's loss is smaller, or resolve when the complaint still lands.
- **Peak and ending:** the peak is the first storm after a cover change with a visibly smaller bar; the ending is the recap's soil-kept ledger. Remove shame: a complaint should invite a response, not punish without a path.

## Juice and feedback moments

- **Storm loss posts** (level 2): the erosion bar drops to the settled amount and the waterway line lights once; reduced motion: final bar and a text delta `-0.4 t/ha`; sound: a brief rain swell, opt-in.
- **Cover change settles** (level 2): the cover ring fills to the new percent and the trend arrow flips to `falling`; reduced motion: final ring and arrow; sound: none.
- **Complaint resolved** (level 3, milestone): the inbox item folds into a `Resolved` stamp and the standing meter settles; reduced motion: static stamp and final meter; sound: one warm note, opt-in.
- **First erosion read** (level 1): the `Why` expander reveals slope, cover and rain with a quiet highlight; reduced motion: no transition; sound: none.

## Open questions

- Should the neighbour be a recurring named character, or an anonymous waterway notice?
- Is t/ha the right loss unit for students, or would a more tangible unit teach the scale before switching to metric?
- How visible should the profit cost of conservation be before the recap without turning the field into a spreadsheet?
- Is a per-storm card worth an engine event ledger, or is a clearly-labelled daily estimate from rain × rate enough for teaching?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field's erosion card shows slope, cover and drainage before the first storm.
- [ ] A storm visibly removes soil and P/K, attributed to the field and the receiving waterway (or an honest "not named").
- [ ] A water-quality complaint shows its standing consequence and a way to answer it.
- [ ] Lost topsoil and nutrients are reflected in the soil report and reconciled in the recap.
- [ ] Any erosion or runoff value the engine does not publish shows an honest unavailable state.
- [ ] No raw tool name, JSON or field id appears on the erosion card, tillage picker or complaint inbox; fields and waterways are named.
- [ ] Every erosion figure carries its unit (t/ha or kg/ha), an "engine estimate" tag where it is modelled, and the inputs it used.
- [ ] The tillage picker shows cover before/after, cost and window before Confirm, and ends in a receipt naming the applied policy.
- [ ] A disabled policy states its reason and next workable day; Escape closes the picker with focus back on the erosion card.
- [ ] A test names the behaviour: a storm posts soil and P/K loss attributed to field and waterway, and a cover change lowers the next storm's loss.
- [ ] `desks.crop.soilBalance` is read by at least one Guided Farm surface (a client test would fail today).
- [ ] The complaint chain's standing delta equals the settled debit, and an answered complaint stays visible as resolved.
- [ ] The erosion alert copy contains no raw tool name or field id.

## Core dependencies (out of scope)

- Erosion loss, P/K runoff, slope and cover fractions, waterway sediment and the complaint record are engine systems (`agronomy.ts:1508-1540`; `soil.ts:1246-1260,1373-1391`); the UI displays their values and never recomputes them.
- Receiving-waterway identity does not exist in `FieldDrainage` (`tile-drainage.ts:28-67`); naming it is an engine/field-identity addition.
- Per-storm erosion attribution needs an engine event ledger; today only an annual rate and a stand total exist (`agronomy.ts:1508-1530,1989-1994`).
- Community standing effects of a complaint response are engine authority (`community.ts:191-199`).
- Topsoil depth is not a field in the engine (`field-state.ts:31-37,94`); the soil report's topsoil row is an engine addition.
- Yield and settlement debits from lost topsoil and nutrients remain engine authority (`yield.ts:369-384`).
