# Mineral-and-copper-safety farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/75-mineral-copper-safety-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - mineral cover, deficiency flags, a provisional copper band and withdrawal clocks are observed, and the copper curve is published through read-only tools, but there is no Minerals card, copper-risk card, dose sheet or outcome card, and a toxic mineral dose returns `OK`.

## What the prompt asks for

- Read the mineral picture - inventory, daily need, days of cover, deficiency flags, condition trend and copper band - without implying a diagnosis the engine cannot make.
- Dose `mineral-mix` or `sheep-mineral` from a real inventory lot in kilograms, debit the lot, clear only the flags that are truly corrected, and watch the Night consume reserves.
- Keep deficiency evidence honest: flags come from persisted state, and a player cannot invent a flag that creates a health or economic effect.
- Respect copper: assess risk read-only, then commit; a toxic dose books health and head loss, a vet cost, individual stamps or group treatment, and a 28-day withdrawal.
- Live with withdrawal: it blocks every live-animal and product outlet through the sale gate, with the release day visible.
- Watch the hazard interplay: mycotoxin, abrupt feed switches, species cross-use and copper mismatch reach condition, mortality and observations without bypassing the mineral safeguards.
- Judge cost: mineral purchases, inventory consumed, vet bills, condition and survival, and terminal herd NAV through a second dosing cycle.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mineral picture: inventory, need, cover, flags, condition, copper band | no | partial | partial | `HerdObservation.mineral` publishes flags and a provisional band (`src/farmbench/engine/observe.ts:1317-1320`); `mineralStatus` and `mineralBalanceReport` compute them (`src/farmbench/engine/livestock-nutrition.ts:186-207,317-339`); `assess_mineral_status` is a read-only tool (`src/farmbench/tools/registry/w3-read-tools.ts:493-542`); no frontend module reads `mineral` (`src/_astro/src/game/herd-plan.ts:128-235`) |
| Dose minerals from a real lot and let Night consume reserves | no | partial | partial | `mineralsFollowup` debits the lot and clears at most one oldest flag (`src/farmbench/tools/livestock/registry-livestock-followups.ts:667-860`); `applyMineralTick` eats need and clears at Night (`src/farmbench/engine/livestock-nutrition.ts:134-165,285-303`); only the generic schema form is exposed (`src/_astro/src/game/action-catalog.ts:1249-1265`) |
| Honest deficiency evidence | partial | partial | no | `deriveMineralDeficiencies` reads cover, condition and health (`src/farmbench/engine/livestock-nutrition.ts:257-268`); caller flags are echoed as ignored (`src/farmbench/tools/livestock/registry-livestock-followups.ts:864-910`); flags carry no source or age |
| Assess copper read-only before commit | no | partial | partial | `assessCopperRisk` returns a band, severity and recommendation (`src/farmbench/engine/livestock-nutrition.ts:648-673`); `assess_copper_risk` is a tool (`src/farmbench/tools/registry/w3-read-tools.ts:544-616`); the minerals form never links to it (`registry-livestock-followups.ts:667-860`) |
| Toxic dose books health/head/vet/withdrawal | partial | partial | partial | `assessCopperPoisoning` (`src/farmbench/engine/livestock-nutrition.ts:531-604`), 28-day withdrawal (`:98-99`), 100-head cap (`:111`), `applyCopperPoisoning` (`:764-886`); the tool still returns `OK` with an outcome tag (`src/farmbench/tools/livestock/registry-livestock-followups.ts:809-860`) |
| Withdrawal blocks every outlet with release day | yes | yes | partial | `withdrawalClocks` and `saleBlock` on the herd page (`src/_astro/src/game/herd-plan.ts:281-329,625-652`); banner on the Health tab (`src/_astro/src/components/game/animals-desk.tsx:299-313,711-721`); only `N day(s) remaining`, no release date or outlet list |
| Hazard interplay: mycotoxin, abrupt switch, cross-use, copper mismatch | partial | partial | no | `assessFeedHazard` names each code (`src/farmbench/engine/livestock-ration.ts:391-451`); the feed path computes assay and hazard (`src/farmbench/tools/livestock/registry-livestock.ts:697-760`); no cause card reaches the player |
| Compare cost: minerals, vet, condition, NAV | no | no | no | No mineral or copper cost lines exist in the season recap; the herd page has no cost section |
| Preview lot, kg, cost, expected flag change, copper band, withdrawal | partial | partial | no | Generic dry run and `OutcomeBanner` only (`src/_astro/src/components/game/action-dialog.tsx:145-151,249-357`); no copper band or withdrawal in the preview |
| Night result says which flags cleared | partial | partial | partial | The tool returns flags and balance (`src/farmbench/tools/livestock/registry-livestock-followups.ts:845-860`); no persistent card keeps the last Night's mineral outcome |
| Flag source and age, changed only with an engine timestamp | no | partial | no | Only `daysSinceSupplemented` is published (`src/farmbench/engine/livestock-nutrition.ts:186-207`); no per-flag provenance is persisted |
| 100-head attribution cap stated with its gate consequence | no | partial | partial | The gate computes `attributionCapped` and `attributionCapHead` (`src/farmbench/engine/livestock-sale-gate.ts:322-324`); the sale response drops them (`src/farmbench/tools/livestock/registry-livestock-sales.ts:421-460`) |
| Copper risk alert reaches the player | partial | partial | partial | Sheep plus cattle mineral-mix raises a high alert (`src/farmbench/engine/observe.ts:2972-3001`); suggestions can surface it (`src/_astro/src/game/suggestions.ts:291-305`) |
| Keyboard path, text-first band, units, reduced motion, plain copy | partial | no | no | Withdrawal is in the glossary (`src/_astro/src/game/glossary.ts:149-155`); no copper, mineral, mg/kg or cover entry; the condition gauge is text-backed (`animals-desk.tsx:355-382`) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- `HerdObservation.mineral` and `HerdObservation.withdrawalClocks` reach the client, but `herd-plan.ts` has no mineral reader and the herd page has no Minerals card or copper row (`src/_astro/src/game/herd-plan.ts:128-235`).
- There is no Guided entry for `minerals`, `assess_mineral_status` or `assess_copper_risk` in the action catalog; the only path is More tools -> `manage_livestock` with a free-text `action`.
- The copper risk confirm does not exist: `assessCopperRisk` is never called by the minerals form, so the band is not shown before the dose.
- A toxic dose is reported as `code: OK` with `outcome: COPPER_TOXICITY`; `OutcomeBanner` classifies it as "Done" and `language.ts` has no copper text (`src/_astro/src/components/game/outcome-banner.tsx:69-83,179-191`, `src/_astro/src/game/language.ts:3-30`). The head lost, vet cost and withdrawal live only in unrendered details.
- `attributionCapped` is computed by the gate but not forwarded by the sale tools (`src/farmbench/tools/livestock/registry-livestock-sales.ts:421-460`), so the UI cannot state the cap even in words.
- Deficiency flags are bare strings with no source or age; the prompt's "source and age" requirement needs engine work, not just UI.
- No mineral/vet/NAV cost lines exist to compare two dosing cycles.

## Proposed UX

- **Herd page "Nutrition" tab** (one new tab beside Health, not a new desk): a Minerals card and a Copper card, both collapsed by default to a one-line status.
- **Minerals card:** a status line (`Cover 6.2 days - 2 flags - last dosed 4 days ago`), a flag list with a source word (`low cover`, `low condition`, `poor health`) and `since` only when the engine publishes it, inventory lots with product name and kg, and one primary `Dose minerals` button. No flag is painted green until the Night result says it cleared.
- **Dose sheet:** lot picker filtered to `mineral-mix`/`sheep-mineral` with kg on hand, quantity in kg with the lot's available maximum, cost, `Clears at most: 1 oldest flag`, and a before/after cover line labelled as an estimate. The confirm restates the copper band when the herd is sheep and the chosen lot is cattle mineral.
- **Copper card:** species and product selectors, dose, a risk band with its reason (`Caution: sheep dose of cattle mineral`), the recommended `sheep-mineral`, and a read-only `Assess` that never consumes a lot. The commit button repeats the possible 28-day withdrawal.
- **Outcome card:** after any dose, a settled card in the tone of the result - `Cleared: iron` or `Copper toxicity: 3 head lost, $420 vet, 28-day withdrawal, release day 240` - never a green "Done".
- **Withdrawal chip:** on the herd header and every sale ticket: product, days left, release date, blocked outlets and a link to the Health tab.
- **Condition trend:** the existing condition gauge plus a copper-band marker with a text summary (`Band: high - cattle mineral in a sheep herd`).
- **Empty state:** `No mineral flags. Flags appear here when the engine reports a deficiency.`
- **Primary flow:** open Nutrition -> read cover and flags -> open the dose sheet -> pick a species-correct lot -> see kg, cost, flags expected to clear and the copper band -> confirm -> read the Night result -> if toxic, read the outcome card and the withdrawal chip -> plan the next dose after release.

## Data and server needs

- Add a bounded `DeskViews.herdNutrition` slice in `src/_elysia/app/src/protocol.ts:931-963`, built in `src/_elysia/app/src/sessions/observation.ts:610-653` from `mineralStatus`, `mineralBalanceReport`, the herd copper band and withdrawal clocks, capped per herd.
- Extend `HerdDetailView` (`src/farmbench/engine/observe.ts:1366-1382`) with `mineral`, `withdrawal` and `withdrawalClocks`, which are already in `HerdObservation` (`:1317-1340`).
- Forward `attributionCapped` and `attributionCapHead` from the sale gate (`src/farmbench/engine/livestock-sale-gate.ts:322-324`) in every livestock sale and product sale response (`src/farmbench/tools/livestock/registry-livestock-sales.ts:421-460`).
- Publish the last Night mineral outcome (cleared flag, cover after) on the herd observation so the card can show `cleared on day N` instead of a transient tool result.
- Per-flag source and age need persisted provenance in `HerdMineralState`; until then the UI shows the derivable source and an honest `age not recorded`.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69-91`); mineral and treatment ids are player-visible.

## Accessibility

- Keyboard: Nutrition tab -> Minerals card -> lot picker -> kg -> Review -> Confirm, with focus trapped in the sheet and restored to the card.
- No colour-only risk: the copper band, withdrawal and each deficiency flag carry an icon and a word; the band is text first.
- Units: kg, head, days, $ - tabular figures; mg/kg shown only where the engine publishes it.
- The copper band and condition trend have a text summary; no chart is required.
- Reduced motion removes the gauge pulse and flag fade; sound is opt-in; every meaning survives motion off.

## Player mental model and learnability

- **Prerequisites:** animals need small amounts of minerals; too much copper hurts sheep; a treated animal's products may need time before sale.
- **Likely misconception:** "More minerals is always better." Copper has a narrow safe band and sheep are far more sensitive than cattle, so the copper card shows the band before the dose and explains the first toxicity instead of only penalizing it.
- **First success:** clearing one deficiency flag with one honest, species-correct dose.
- **Teaching order:** flags and lots, then a dose, then the Night result, then copper assessment, then a toxic outcome, then withdrawal.
- **Safe practice:** a practice herd; copper assessment is read-only; a dose is previewed; the withdrawal is visible before any sale.

## Usability risks

- **A mineral dose goes to the wrong species** - prevention: lots filter by species and the copper band appears before confirm; recovery: the outcome card explains toxicity and names the withdrawal release day.
- **A flag is assumed cleared when it is not** - prevention: only the Night result clears a flag, with a timestamp; recovery: the flag history shows the dose and its result.
- **Withdrawal is discovered at sale** - prevention: the chip is on the header and every ticket; recovery: the release date and blocked outlets.
- **A toxic dose looks like success** - prevention: `outcome: COPPER_TOXICITY` renders as a warning/failure card with head lost and vet cost; recovery: the withdrawal chip and the vet action.
- **The attribution cap silently changes the gate** - prevention: when the cap applies, the card says how many head are stamped individually and how many are group-treated and what that means for sale blocks; the UI never pretends to know the cap before the engine publishes it.

## Emotional experience and pacing

- **Before:** careful attention, like reading a chart.
- **During:** a precise, slightly tense dose decision, sharper at the copper card.
- **After:** quiet satisfaction at a cleared flag; real alarm and responsibility after a toxicity.
- **Peak and ending:** the first fully balanced herd is the peak; the season cost summary is the ending. Remove the feeling of random loss: every flag and every death has a named cause.

## Juice and feedback moments

- **Flag cleared** (level 2): the flag fades to `cleared on day N` with a small check; reduced motion: static text swap; sound: none.
- **Copper caution band** (level 1): the band appears with its reason as the dose changes; reduced motion: static band; sound: none.
- **Toxicity booked** (level 2): the outcome card settles on head lost, vet cost and withdrawal; reduced motion: static card; sound: one low tone, opt-in.
- **Withdrawal released** (level 3): the chip turns to `released` on the release day and the sale re-enables; reduced motion: static chip; sound: one warm tone, opt-in.

## Open questions

- Should copper risk be shown as a band, a number, or a story warning?
- How should the attribution cap be explained so a student sees why a group treatment blocks more than expected?
- Is a mineral deficiency best taught by a visual animal cue or by a lab-style report?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Deficiency flags show their source and age, and change only with an engine timestamp.
- [ ] A mineral dose shows lot, kg and cost, and the Night result says which flags cleared.
- [ ] Copper risk is shown read-only before any dose, with the reason.
- [ ] A toxic dose shows head lost, vet cost and the 28-day withdrawal, and the withdrawal blocks every outlet.
- [ ] A species/product mismatch is prevented or explained before it is committed.
- [ ] The 100-head attribution cap is stated where it applies, with its sale-gate consequence.
- [ ] The season summary separates technical support from economic viability.

## Core dependencies (out of scope)

- Mineral balancing, deficiency validation, copper assessment and consequences, withdrawal days and sale-gate authority are engine-owned; the UI displays their results.
- Per-flag source and age need persisted provenance in the mineral state; the UI cannot invent it from bare flag strings.
- The gate now publishes `attributionCapped` and `attributionCapHead`; forwarding and rendering them is frontend work, not an engine change.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - `HerdObservation.mineral` and `HerdObservation.withdrawalClocks` reach the client, but `herd-plan.ts` has no mineral reader and the herd page has no Minerals card or copper row (`src/_astro/src/game/herd-plan.ts:128-235`).
  - There is no Guided entry for `minerals`, `assess_mineral_status` or `assess_copper_risk` in the action catalog; the only path is More tools -> `manage_livestock` with a free-text `action`.
  - The copper risk confirm does not exist: `assessCopperRisk` is never called by the minerals form, so the band is not shown before the dose.
  - A toxic dose is reported as `code: OK` with `outcome: COPPER_TOXICITY`; `OutcomeBanner` classifies it as "Done" and `language.ts` has no copper text (`src/_astro/src/components/game/outcome-banner.tsx:69-83,179-191`, `src/_astro/src/game/language.ts:3-30`). The head lost, vet cost and withdrawal live only in unrendered details.
  - `attributionCapped` is computed by the gate but not forwarded by the sale tools (`src/farmbench/tools/livestock/registry-livestock-sales.ts:421-460`), so the UI cannot state the cap even in words.
  - Deficiency flags are bare strings with no source or age; the prompt's "source and age" requirement needs engine work, not just UI.
  - No mineral/vet/NAV cost lines exist to compare two dosing cycles.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
