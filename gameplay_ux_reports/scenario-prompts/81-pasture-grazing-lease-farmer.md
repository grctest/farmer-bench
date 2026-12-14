# Pasture and grazing-lease farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/81-pasture-grazing-lease-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk now carries a real pasture section (rotation board with rest bars and gate words, paddock verbs, a stocking meter against the sustainable band, a reserves card and a lease sheet with basis, AUM conversion and rent schedule), but the pasture map and table view, per-field intake, season summary, fence/water alerts, grazing-specific previews, glossary, AI rotation trace and practice herd are still missing.

## What the prompt asks for

- A Land desk with a Pasture map, Lease sheet, Rotation board, Stocking card, Reserves card and a season summary.
- Herd forage demand, leased acres or AUMs, standing forage, rest, residual, water, fence and stocking density seen before the herd moves.
- `lease_pasture` by acres plus a per-acre rate or by AUM plus a per-AUM rate, mutually exclusive, with the lease basis and rent schedule shown.
- Assign, check rotation, graze, rotate on, fix fence and heat water, knowing how a leased field becomes grazable and without assuming a paddock-creation tool.
- Rest the vacated paddock, watch parasite load decay and degraded ceilings recover, and do not invent a rest action that does not exist.
- AU conversion, aggregate acres, sustainable density, and the condition penalty and mortality uplift when overstocked.
- Grazed feed sufficiency, reserve cover, condition, product outcomes, and stored forage as a winter fallback without double counting.
- A year judgement: rent, feed, condition, mortality and terminal NAV, with technical support separate from economic viability.
- Preview before commitment and warnings after; never hide the rent, the AUM conversion, the density band, or which fields the herd is actually eating (F1).
- Keyboard map navigation, non-colour status, unit toggle, table view, reduced motion, opt-in sound, and first-use explanations of AUM, residual, rest and stocking density.
- Practice mode and journal rejections with a plain code and the next valid action.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pasture map with paddock tiles and a table toggle | no | no | no | The only pasture rendering is the list board (`animals-desk.tsx:2155-2273`); the desk slice has no geometry (`protocol.ts:1290-1301`) |
| Lease sheet with basis, conversion, rent schedule and annual preview | partial | no | no | Reads basis/AUM/rate/installments after the fact (`animals-desk.tsx:2407-2451`); the lease dialog exposes only acres/AUM/rates (`registry.ts:480-487`) and no rent preview |
| Rotation board sorted by rest, gate word and next paddock | yes | partial | no | Sort and next line (`animals-desk.tsx:2164-2205`); gate words (`:2146-2153`); tools (`registry/housing.ts:1132-1157`) |
| Paddock verbs Graze, Rotate on, Fix fence, Heat water | yes | partial | no | Wired per paddock (`animals-desk.tsx:2257-2268`); tools (`registry/housing.ts:1120,1298,1311`) |
| Rest days and residual shown before grazing, penalty explained after | partial | partial | no | Rest bar and residual band (`animals-desk.tsx:2229-2247`); gates 21 d / 8 cm (`grazing.ts:81-83`); `overgrazed` is returned (`registry/housing.ts:961-963`) but no after-the-fact explanation appears |
| Stocking card: AU, acres, density against the band, overstock consequence | yes | no | no | Meter and consequence copy (`animals-desk.tsx:2275-2337`); bands (`housing-grazing.ts:96-176`) |
| Reserves card: grazed intake, stored feed, cover days, condition | partial | partial | no | Only pasture acres, hay kg and silage quality (`animals-desk.tsx:2339-2365`); reserve view (`housing-grazing.ts:220-225`) |
| Per-field intake and the F1 discrepancy | no | no | no | Intake debits fields in order and returns one aggregate (`livestock-tick-helpers.ts:127-166`); nothing is projected per field |
| Season summary separating technical support from economic viability | no | no | no | `SeasonRecapInput` has no pasture input (`season-recap.ts:46-55`) and the journal categories carry no pasture rows (`:67-72`) |
| Empty state teaching the first pasture lease | yes | no | no | Card empty state (`animals-desk.tsx:2480-2515`), lease empty state (`:2400-2404`), board empty state (`:2173-2190`) |
| Journal rejection with a plain code and the next action | partial | partial | no | Only `FENCE_DOWN` is translated (`language.ts:181`); `PASTURE_REST_REQUIRED` and `WATER_FROZEN` are missing; the gate message and enabling tool exist in tool data (`registry/housing.ts:835-844`) |
| Fence and water alerts outside the board | no | no | no | The alert feed covers obligations, fields, crops and herds (`observe-alerts.ts:316,1141,1196,1541`) but no paddock; fence/water words live only on the row (`animals-desk.tsx:2248-2255`) |
| Grazing-specific preview (rent, grazing days, rest reset, density after, condition risk) | no | no | no | The generic preview flattens primitives (`preview-details.ts:17-63`) and the shared dialog (`action-dialog.tsx:250-417`) has no grazing lines |
| Field or paddock target in the lease dialog | no | no | no | The fallback schema lists acres/AUM/rates only (`registry.ts:480-487`); the handler reads `fieldId` (`registry/leases.ts:1364`) but does not advertise it |
| AI rotation trace grouping | no | no | partial | `decision-trace.ts:29` maps `manage_pasture`; rotate/graze/check fall through to `other` (`:86-95`) |
| Practice herd for grazing | no | no | no | Only the practice session badge exists (`farm-summary.tsx:163`); there is no practice herd or grazing sandbox |

## Gaps

- **Wrong desk.** The pasture slice is mounted only on the Animals desk (`animals-desk.tsx:2815-2819`), not the Land desk the prompt names, and `Manage pasture` is filed under the crops verb (`action-catalog.ts:274-282`).
- **No map or table.** `RotationBoard` is a single sorted list (`animals-desk.tsx:2155-2273`) with no tile grid, no per-paddock table view and no map selection; `PastureDeskView` carries no coordinates or adjacency (`protocol.ts:1290-1301`).
- **The lease sheet is post-hoc, not a decision surface.** `lease_pasture` (`registry/leases.ts:1331`) has no declared `inputSchema`, so the generated schema exposes only acres/AUM/rates (`registry.ts:480-487`) and the dialog cannot prefill a field or paddock. The basis badge and rent schedule appear only after the agreement exists (`animals-desk.tsx:2407-2451`); there is no annual-cost preview or mode tabs.
- **Rate honesty is a journal suffix.** `lease_pasture` returns `ignoredArgs` (`registry/leases.ts:1595`), and the turn journal prints "the farm ignored: ..." (`GameScreen.tsx:500-503`) but the lease sheet does not say which rate input was honoured or why the other was ignored (F2).
- **Rest gate is shown, recovery is not.** The row shows rest `x/y d` and the residual band, but the post-graze consequence - regrowth delay, ceiling loss, recovery time - is never explained. `graze_paddock` returns `overgrazed` (`registry/housing.ts:961-963`), and `RESIDUAL_MIN_CM` / `OVERGRAZE_CEILING_FACTOR` (`grazing.ts:83,87`) have no player-facing wording.
- **No per-field intake.** `pastureIntake` walks fields in order, debits each until demand is met, and returns only kg/head (`livestock-tick-helpers.ts:127-166`). The stocking card therefore cannot show which field was eaten, so the F1 trust mismatch cannot be surfaced even honestly.
- **Stocking shares one acreage number.** Every herd row is priced against the same total (`observe-views.ts:912-958` via `grazeablePastureAcres`, `housing-grazing.ts:111-135`), which is correct for the band but hides that the acreage basis falls back to assigned acres when all grass is eaten.
- **Reserves card is thin.** It shows pasture acres, estimated hay and silage quality (`animals-desk.tsx:2339-2365`); grazed intake, cover days and herd condition - the prompt's reserve story - are not there.
- **No season learning.** `season-recap.ts:46-55` carries no pasture input and `:67-72` no pasture journal category, so rent, feed, condition, mortality and NAV cannot be judged as the prompt asks.
- **Glossary holes.** Only `animal-unit` exists (`glossary.ts:215-221`); AUM, residual, rest and stocking density are used on screen without a first-use explanation.
- **No proactive alerts.** A down fence or frozen water is only visible if the player opens the board; the alert builders cover obligations, fields, crops and herds (`observe-alerts.ts:316,1141,1196,1541`) and none of them reads a paddock.
- **The "Next" hint is not a suggestion.** The board's next line (`animals-desk.tsx:2198-2205`) is computed inline from rest and residual; the suggestion set (`suggestions.ts:120-365`) has no rotation, residual or stocking suggestion.
- **No AI grouping.** `decision-trace.ts:29` maps `manage_pasture` to animals, but `rotate_pasture`, `graze_paddock` and `check_rotation` map to `other` (`:86-95`), so the cockpit cannot read a rotation as one story.
- **No pasture desk tests.** The 10 passing tests are engine readout tests (`tests/unit/p2-environmental-observability.test.ts:264-345`); the `pastureDeskView` projection (`sessions/observation.ts:1181-1331`) and the board have none.

## Proposed UX

- **Keep the Animals card but add `Map | Table`.** The map is a capped grid of paddock tiles (acres-sized), each with a grass bar, `Rest 12/21 d` ring, residual `9 cm` chip, parasite band, water and fence icons with words, an `Empty` or `Herd H-1` badge, and a "current paddock" outline; the table is one row per paddock with the same columns. Both use the existing `PasturePaddockView` fields (`protocol.ts:1220-1241`) and never recompute them.
- **Paddock card (selection):** a header with acres, forage kg/ha, residual band and parasite days-to-clean; a gate strip that names the refusing gate in plain words (`Fence down`, `Water frozen`, `Rest 9 d more`) and the enabling verb; and the verbs `Graze`, `Rotate on`, `Fix fence`, `Heat water` prefilled with the paddock (the `paddockPrefill` pattern at `animals-desk.tsx:2101-2108`).
- **Lease sheet as a decision surface:** `Per acre | Per AUM` tabs (Home/End), the inactive rate disabled, the conversion line `1 AUM = 1 acre at sustainable stocking` from `GRAZING_ACRES_PER_AUM` (`lease-engine.ts:94`), an annual rent preview from acres × rate or AUM × per-AUM rate, and a chosen-field line showing the field the lease will bind.
- **Rotation board:** keep the rest sort and gate badge, add the residual band word before the graze verb, and make `Next:` explain itself fully ("P-3: 24 d rest, 12 cm residual, fence ok, water thawed"). Show a compact rotation history per paddock (`last grazed day`, `ceiling 82% of max`).
- **Stocking card:** per-herd row with head, AU, acres, `density / sustainable` meter, band word, and the consequence sentence (`condition -X pts/day, mortality +Y%/day`) already at `animals-desk.tsx:2328-2330`; add the density basis line ("all pasture acres count for density; intake is per field").
- **Reserves card:** add grazed intake kg, stored hay/silage days of cover and the herd condition reading beside the existing acres/hay/silage-quality rows, with the no-double-count note.
- **Flow:** Animals -> Pasture -> read the board -> open a paddock -> fix fence/heat water -> check rotation -> graze or rotate -> watch the rest ring and the next line -> lease more acres when the band turns amber -> read the season summary.

## Data and server needs

- `PastureDeskView` (`protocol.ts:1290-1301`) already carries paddocks, stocking, reserve, leases, pasture acres and `acresPerAum`; keep it the single slice and add `perFieldIntake` (field, acres, kg taken, share of demand) and a `densityBasis` string.
- Project per-field intake at the tick seam (`livestock-tick-helpers.ts:127-166`): return the debited fields with kg per field instead of only `pastureFeedKgPerHead`, then forward it in `sessions/observation.ts:1181-1331`.
- Add `ignoredArgs` and the honoured basis to the lease preview, and expose `fieldId` in the lease fallback schema (`registry.ts:480-487`) so the dialog can target a pasture field.
- Extend preview details for `graze_paddock`, `rotate_pasture` and `lease_pasture` with rent, expected grazing days, rest reset, density after the move and condition risk, instead of the generic flattening (`preview-details.ts:17-63`).
- Feed paddock fence/water/rest state into the alert or deadline projection with the enabling tool, the way other alerts carry `enablingTool`.
- Add a `pasture` block to `SeasonRecapInput` (`season-recap.ts:46-55`): rent, grazed intake, supplement, condition change, mortality and terminal herd value, split into technical support and economic result.
- Map `rotate_pasture`, `graze_paddock`, `check_rotation` and `establish_paddock` to the animals domain in `decision-trace.ts` (`:29`, `:86-95`) and group them as one rotation trace.
- Keep the 40-paddock projection cap and the `truncated` flag (`sessions/observation.ts:156,1328`) so the map degrades honestly; the 65th-paddock engine `TypeError` (F3) stays an engine issue.

## Accessibility

- Keyboard: the paddock grid is a single tab stop with arrow-key roving focus, Enter opens the paddock card, Escape returns; the `Map | Table` toggle is a real control, and the lease tabs use Home/End. The herd-page tablist (`animals-desk.tsx:1811-1830`) is the existing pattern.
- No colour-only status: rest carries `Rest x/y d` text, residual a cm value plus band word, fence and water an icon plus `ok/down` and `heated/unheated` (`animals-desk.tsx:2234-2255`), and the stocking band a number.
- Units: acres, AUM, kg/ha, cm, AU/ha, `$`/acre and `$`/AUM with tabular figures; a unit toggle for hectares, and the AUM conversion always visible next to AUM inputs.
- The map has a table view with one row per paddock, and the per-field intake discrepancy is a table line, not a smoothed tile.
- Reduced motion removes tile transitions but keeps the rest ring and numbers (the global block at `global.css:216`); sound stays opt-in.
- Copy is 8th-grade, and AUM, residual, rest and stocking density get a glossary entry on first use (the gap at `glossary.ts:215-221`).

## Player mental model and learnability

- **Prerequisites:** grass regrows when rested, a cow eats a lot, and rented land has rent and terms.
- **Likely misconception:** "a paddock with green grass is ready." Rest days and residual height matter more than colour, so the tile and card must show `Rest x/y d` and residual before the graze verb enables.
- **First success:** one full rotation - graze a rested paddock, see the rest ring start on the vacated one, and see the herd condition hold or gain.
- **Teaching order:** the board, then a lease with its basis, then a graze, then a rotate, then rest/recovery, then stocking density.
- **Safe practice:** a practice herd on a sandbox pasture; every graze/rotate shows a preview; the lease is confirmed with its annual cost before signing.

## Usability risks

- **The herd is grazed on an unrested paddock** - prevention: the rest bar and the gate word disable the verb on the tile; recovery: the paddock card names the regrowth penalty and the recovery days after the overgraze.
- **AUM and acres are confused** - prevention: the lease sheet shows the basis tab, the conversion line and the annual cost before confirm; recovery: the stocking card explains both numbers and the density basis.
- **Overstocking is not felt until condition falls** - prevention: density against the band is always shown with the consequence sentence; recovery: the season summary attributes the condition and mortality to stocking.
- **Trust mismatch: all acres count for density but only one field is eaten** - prevention: the card shows per-field intake and says the density basis out loud; recovery: the season summary names the engine gap instead of smoothing it.

## Emotional experience and pacing

- **Before:** landless ambition - a herd, a rented map and a rent decision.
- **During:** attentive walking of the paddocks, the satisfaction of a clean rotation, tension when the grass is short and the band turns amber.
- **After:** relief when the herd is fed and the pasture recovers; the weight of the rent line.
- **Peak and ending:** the first full rotation cycle is the peak; the year-end NAV with the herd in good condition is the ending. Remove vagueness: every decision shows what it costs in grass, money and days.

## Juice and feedback moments

- **Rotation complete** (level 2): the vacated tile settles into a resting state and the rest ring starts; reduced motion: static tile change with the new `Rest 0/21 d`; sound: soft grass, opt-in.
- **Lease signed** (level 3): the new field outline settles on the map with its rent chip and the annual cost; reduced motion: static outline plus the number; sound: one warm stamp, opt-in.
- **Stocking warning** (level 2): a calm amber card with density, band word and the consequence; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the default unit be acres or hectares for a student, and should AUM ever be the primary number?
- How much of the AUM math should be shown versus done for the player before it becomes homework?
- Is the pasture map the primary teaching surface, or is the rotation list enough for a first season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Leasing accepts exactly one basis (acres or AUM) and shows the conversion and rent schedule before confirm.
- [ ] A leased field's path to grazable is explained without assuming a paddock-creation tool.
- [ ] Rest days and residual are shown before a paddock can be grazed, and the penalty is explained after.
- [ ] Rotating rests the vacated paddock and the rest is visible on the tile.
- [ ] Stocking density against the sustainable band is always visible, and overstocking consequences are explained.
- [ ] Grazed intake reaches sufficiency and reserves without double counting pasture.
- [ ] The UI shows actual per-field intake when density aggregates all acres.
- [ ] The season summary separates technical support from economic viability.
- [ ] A down fence or frozen water reaches the player without opening the board, and each offers its enabling verb.

## Core dependencies (out of scope)

- Lease calculation and rent settlement, paddock rest, residual, growth, parasite decay, AU conversion, stocking penalties, pasture intake and condition drift are engine-owned (`grazing.ts:243-368`, `housing-grazing.ts:137-176`, `lease-engine.ts:94,131-143`); the UI displays their results.
- The prompt's F1 (intake debiting only the first eligible field while density aggregates all acres), F2 (an honoured rate input listed as ignored) and F3 (a 65th paddock throwing a `TypeError`) are engine issues; the current intake helper already walks several fields in order but returns no per-field figure (`livestock-tick-helpers.ts:127-166`), so the UI can name the gap but cannot show the split until the engine publishes it.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices; desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - **Wrong desk.** The pasture slice is mounted only on the Animals desk (`animals-desk.tsx:2815-2819`), not the Land desk the prompt names, and `Manage pasture` is filed under the crops verb (`action-catalog.ts:274-282`).
  - **No map or table.** `RotationBoard` is a single sorted list (`animals-desk.tsx:2155-2273`) with no tile grid, no per-paddock table view and no map selection; `PastureDeskView` carries no coordinates or adjacency (`protocol.ts:1290-1301`).
  - **The lease sheet is post-hoc, not a decision surface.** `lease_pasture` (`registry/leases.ts:1331`) has no declared `inputSchema`, so the generated schema exposes only acres/AUM/rates (`registry.ts:480-487`) and the dialog cannot prefill a field or paddock. The basis badge and rent schedule appear only after the agreement exists (`animals-desk.tsx:2407-2451`); there is no annual-cost preview or mode tabs.
  - **Rate honesty is a journal suffix.** `lease_pasture` returns `ignoredArgs` (`registry/leases.ts:1595`), and the turn journal prints "the farm ignored: ..." (`GameScreen.tsx:500-503`) but the lease sheet does not say which rate input was honoured or why the other was ignored (F2).
  - **Rest gate is shown, recovery is not.** The row shows rest `x/y d` and the residual band, but the post-graze consequence - regrowth delay, ceiling loss, recovery time - is never explained. `graze_paddock` returns `overgrazed` (`registry/housing.ts:961-963`), and `RESIDUAL_MIN_CM` / `OVERGRAZE_CEILING_FACTOR` (`grazing.ts:83,87`) have no player-facing wording.
  - **No per-field intake.** `pastureIntake` walks fields in order, debits each until demand is met, and returns only kg/head (`livestock-tick-helpers.ts:127-166`). The stocking card therefore cannot show which field was eaten, so the F1 trust mismatch cannot be surfaced even honestly.
  - **Stocking shares one acreage number.** Every herd row is priced against the same total (`observe-views.ts:912-958` via `grazeablePastureAcres`, `housing-grazing.ts:111-135`), which is correct for the band but hides that the acreage basis falls back to assigned acres when all grass is eaten.
  - **Reserves card is thin.** It shows pasture acres, estimated hay and silage quality (`animals-desk.tsx:2339-2365`); grazed intake, cover days and herd condition - the prompt's reserve story - are not there.
  - **No season learning.** `season-recap.ts:46-55` carries no pasture input and `:67-72` no pasture journal category, so rent, feed, condition, mortality and NAV cannot be judged as the prompt asks.
  - **Glossary holes.** Only `animal-unit` exists (`glossary.ts:215-221`); AUM, residual, rest and stocking density are used on screen without a first-use explanation.
  - **No proactive alerts.** A down fence or frozen water is only visible if the player opens the board; the alert builders cover obligations, fields, crops and herds (`observe-alerts.ts:316,1141,1196,1541`) and none of them reads a paddock.
  - **The "Next" hint is not a suggestion.** The board's next line (`animals-desk.tsx:2198-2205`) is computed inline from rest and residual; the suggestion set (`suggestions.ts:120-365`) has no rotation, residual or stocking suggestion.
  - **No AI grouping.** `decision-trace.ts:29` maps `manage_pasture` to animals, but `rotate_pasture`, `graze_paddock` and `check_rotation` map to `other` (`:86-95`), so the cockpit cannot read a rotation as one story.
  - **No pasture desk tests.** The 10 passing tests are engine readout tests (`tests/unit/p2-environmental-observability.test.ts:264-345`); the `pastureDeskView` projection (`sessions/observation.ts:1181-1331`) and the board have none.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
