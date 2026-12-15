# Lime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-03-lime.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - lime has the strongest input surface in the game: a dedicated `Lime` card with a per-field pH gauge and verdict, the engine's tons/acre recommendation and expected pH, a spreader-kit state, tons on hand, a buy shortcut and a `Spread lime` action that prefills the rate and spreader; but there is no lag timeline, the rate is not capped at the ceiling in the form, incorporation cannot be chosen, no lime price appears on the card, and the expected pH is drawn from the full-credit curve even when the pass will be surface-applied.

## What the prompt asks for

- Show field pH against the crop's comfortable band and explain why it matters in plain language.
- Let the player buy lime in tons, line up the lime-capable spreader and apply at a chosen rate.
- Make the lag honest: pH moves over time, not on the day of spreading; the card says when movement begins.
- Cap the benefit: more lime is not better; the pH ceiling is shown and respected.
- Show the payoff: better pH -> better nutrient availability -> better yield and quality.
- Guided Farm: a `Soil pH` card in the field drawer, a `Lime recommended` suggestion, a spreader-requirement chip and a lime application card in the plan queue.
- Manual: `More tools` -> `Nutrients` -> `Apply lime`, a spreader kit check and a ton inventory panel.
- AI cockpit: a soil timeline with pH, lime applications and the model's reason.
- A bounded tons/acre stepper (`t/ac` or `t/ha` chip), default at the recommendation, hard-capped at the ceiling; the field picker shows its pH; the spreader row picks an available machine rather than a capability id.
- A pH gauge with the crop band and `low / in band / high`; a lime card with recommendation, price, ceiling, lag and `Spread by Day 40`; a lag timeline (`Spread -> first movement -> settled`); a spreader chip with hire/buy links; history; an empty state.
- Before-commit totals, cost, expected pH, lag and spreader state; on-apply journal and plan card; while-waiting copy; after-lag gauge movement and a field delta; warnings; an in-dialog receipt and the deal before commitment with the expected pH labelled an estimate.
- Tutorials, later layers (zone lime, two-season plan, `Soil steward` badge), specific failures, crew/automation, and the AI's rate and timing choice with the expected pH path.
- Accessibility: pH number plus word, tons with units, a text lag timeline, keyboard wizard, reduced motion, 360 px stacking, clean axe and a spreader chip announced as available or not.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| pH against a band | partial | partial | no | Per-field pH gauge and `Target` line on the Crop desk (`crop-desk.tsx:973-999`; `input-plan.ts:263-351`); the Lime card gauge targets `targetPh` 6.8 (`lime-card.tsx:320-335`), while the optimal band is 6.0-7.0 (`soil.ts:743`) and yields are crop-specific |
| Why pH matters in plain words | partial | partial | no | Nutrient check prints `pH quality N%` and `lime moves pH toward 6.8; above it lime is wasted` (`crop-desk.tsx:906-961`); the glossary explains the band (`glossary.ts:776-789`) |
| Recommendation | yes | yes | no | Engine `limeAdvice` publishes `tonsPerAcre`, `totalTons`, `expectedPh`, `expectedPhDelta` (`observe-alerts.ts:3516-3543`); the card prints `N t/ac recommended · N t over N ac` (`lime-card.tsx:336-351`) |
| Ceiling shown and respected | partial | partial | no | `At ceiling - cannot lime` verdict disables the spread (`lime-card.tsx:136-149`, `276-281`); the rate input has no max (`action-fields.ts:575`), only the engine's `maximum: 10` (`field-work.ts:620-631`) |
| Lag made honest | partial | partial | no | `lagNote` text from `phStatus` (`input-plan.ts:309-344`) and a `Lime <status>` badge (`lime-card.tsx:287-294`); the lifecycle is `none` / `applied_pending_incorporation` / `incorporated` (`foundation-seams.ts:36-43`); no timeline or movement date |
| Spreader requirement | yes | partial | no | Kit badge `No lime kit installed` or `Lime kit · name` (with attached tractor) on the card (`lime-card.tsx:231-247`); `LIME_SPREADER_REQUIRED` copy (`language.ts:187-188`); the engine refuses without an owned spreader kit (`field-work.ts:612`) |
| Hire or buy a spreader | no | partial | no | A kit can be added through `configure_machine` (`lime-card.tsx:362-377`); no contractor/hire shortcut for lime |
| Buy lime | yes | yes | no | `Buy lime` prefills `order-input` with product `lime`, quantity 1 (`lime-card.tsx:174-187`, `249-262`); tons on hand from inventory (`117-126`) |
| Apply lime | yes | yes | partial | `Apply lime` action with `tonsPerAcre` and optional `spreaderId` (`action-catalog.ts:331-342`; `action-fields.ts:321`, `574-577`); the card prefills field, rate and first kitted spreader (`lime-card.tsx:152-171`, `295-318`) |
| Incorporation choice | no | partial | no | The tool accepts `incorporation_planned` (`field-work.ts:634-635`); the guided form does not list it (`action-fields.ts:321`) |
| Price on the card | no | partial | no | No lime $/t on `LimeCard`; the Shop row shows price and stock (`shop-dialog.tsx:540-572`) |
| Hopper capacity / split loads | no | partial | no | Engine reports required hopper loads in the response (`field-work.ts:612`); no pre-check in the form |
| Lag timeline | no | no | no | No component; only the text `Lime pending incorporation` can appear (`lime-card.tsx:290-293`) |
| History | partial | partial | partial | Field records list every lime key (`field-desk.tsx:87-103`); journal keeps the call (`language.ts:440-451`); no per-field lime history card |
| Empty state | partial | partial | no | `No pH reported - run a soil test` per row (`lime-card.tsx:133-135`); card renders `null` when no field has a row (`lime-card.tsx:212-213`); no `No lime in the shed` state |
| Warnings | partial | partial | no | Verdict words, `Lime stale` badge and lesson watch text (`lime-card.tsx:287-289`; `action-fields.ts:1138-1141`); no "no spreader, the load waits" or "won't move before harvest" warning before queueing |
| In-dialog receipt | partial | partial | no | Generic receipt with money lines and a lime flavor line (`action-dialog.tsx:870-981`, `880`) |
| The deal before commitment | partial | partial | no | Only the selected target is summarized (`action-summary.ts:445-488`); expected pH, tons, cost and spreader are not gathered in one block |
| Untested field shows `pH not tested` | yes | yes | no | Verdict `No pH reported - run a soil test` (`lime-card.tsx:133-135`) |
| Units | yes | yes | no | `t/ac` input unit (`action-fields.ts:575`) and tons on hand (`lime-card.tsx:248`) |
| AI rate/timing with expected path | no | no | partial | Decision trace groups `apply_lime` under crops (`decision-trace.ts:71`) with no rate or pH path; timeline is log text (`AIScreen.tsx:235-289`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- **Expected pH assumes full incorporation.** The card's `pH 5.6 -> 6.4 (est. +0.8)` comes from `applyLime` at full credit (`observe-alerts.ts:3528-3529`), but a surface pass books only 30% of the rate (`soil.ts:729-732`). The number must say `assumes incorporated` or show both.
- **No incorporation control.** The engine accepts `incorporation_planned` (`field-work.ts:634-635`) and a tillage pass incorporates pending lime (`crop-operations.ts:1946-1948`), but the guided form hides the flag (`action-fields.ts:321`).
- **The lag is a word, not a plan.** `Lime working - pH movement begins day N` and a `Spread -> first movement -> settled` strip are missing; the card only shows the current status badge (`lime-card.tsx:287-294`).
- **No ceiling cap in the input.** `tonsPerAcre` is `min 0, step 0.1` (`action-fields.ts:575`) while the engine caps at 10 (`field-work.ts:620`) and the advice sets 0 at ceiling (`observe-alerts.ts:3524-3527`); overshooting is refused only after the round trip.
- **No price or cost preview.** The card never shows lime $/t or `tons x price`; the shop has both (`shop-dialog.tsx:540-572`).
- **Spreader row is not a spreader.** `limeSpreaderRows` maps every machine (`lime-card.tsx:92-114`), and `Add lime kit to {firstSpreader.name}` (`lime-card.tsx:224`, `362-377`) can offer a tractor or truck; no capability filter is applied.
- **Tons on hand is a strict match.** `limeTonsOnHand` requires `productId === 'lime'` and `unit === 't'` (`lime-card.tsx:117-126`); a differently named or unit-ed lot reads as 0 t and disables the action.
- **No hopper pre-check.** The engine reports hopper loads after submission (`field-work.ts:612`); the form cannot warn `Hopper capacity exceeded - split into two loads` beforehand.
- **The crop band is missing.** The gauge uses a global target 6.8 and the engine band 6.0-7.0 (`lime-card.tsx:320-335`; `soil.ts:743`), not the selected crop's comfortable range, though the crop pH factor is computed per crop (`soil.ts:745-754`).
- **AI cockpit cannot show the pH path.** Trace rows carry tool names only (`decision-trace.ts:71`, `192-217`).

## Proposed UX

- **`Soil pH` card per field (Field desk, beside the existing Lime card):** pH number with the crop band shaded and the word `low` / `in band` / `high`; `Lime recommended 2.1 t/ac · $52/t · ≈$218` with `Spread by day 40 to affect this crop`; `Ceiling 6.8 - above it lime is wasted`; and `pH begins moving N days after incorporation` when pending.
- **Lag strip:** three dated nodes `Spread day 32 -> First movement day 39 -> Settled day 80`, with the current node marked; plain text and dates under the strip.
- **Rate step:** a bounded stepper in `t/ac` (or `t/ha`) defaulted at the recommendation, hard-capped at the ceiling with the message `Capped at the pH ceiling - extra lime is wasted`, plus an `Incorporate after spreading` checkbox that changes the expected pH from the surface to the incorporated curve.
- **Spreader row:** only lime-capable machines, each with kit state and calibration stamp; if none, `No lime spreader` with `Hire contractor` / `Buy spreader` links that keep the load ready.
- **Review block:** pH now, capped rate, tons, cost, expected pH by the movement date, spreader used and hopper loads, all together; `expected pH` labelled `estimate`.
- **Receipt:** field, tons, cost, expected pH by a future day, spreader, and `Lime another field` / `Done`.
- **Warnings:** `No lime spreader available - hire one or your load waits`, `This field will not move before harvest`, `Rate above the ceiling - the extra is wasted`.
- **Empty states:** `No lime in the shed` with `Buy`; `pH not tested` with `Soil test this field`.
- **AI cockpit:** a `Soil` group with each lime call, tons, spreader and the expected pH path the model saw.

## Data and server needs

- Publish the lime price per ton and a cost estimate with the field advice, or read it from `context.products` in the card (`shop-dialog.tsx:540-557`).
- Publish a movement date or lag days per field in `limeAdvice` (today only `lagNote` text exists, `input-plan.ts:309-344`).
- Publish the crop-specific pH band beside `phOptimalBand` (the global 6.0-7.0 lives in `soil.ts:743`).
- Expose `incorporation_planned` in the guided lime form (`field-work.ts:634-635`; `action-fields.ts:321`).
- Publish hopper capacity and required loads as a preview field, not only a response (`field-work.ts:612`).
- Cap `tonsPerAcre` in the form at the ceiling the advice already computes (`observe-alerts.ts:3524-3527`).
- Filter spreader options to lime-capable machines and annotate them with kit and calibration (`lime-card.tsx:92-114`; `action-fields.ts:625`).
- Normalize lime inventory units or read the actual lot unit (`lime-card.tsx:117-126`).
- Add the expected pH, tons, cost and spreader to the deal block keyed by `action.id === 'lime'` (`action-summary.ts:470-487`) and to the receipt details (`action-dialog.tsx:902-934`).

## Accessibility

- pH is a number plus a word (`5.6 · acidic`), never colour only; the gauge band is labelled.
- Tons carry `t/ac` or `t/ha` per the setting, and the price line carries `$/t`.
- The lag timeline is readable as plain text and dates, not only as a strip.
- The wizard is keyboard-complete with focus return to the field card (`action-dialog.tsx:137`, `225-228`).
- Reduced motion removes the gauge sweep and shows the final value.
- At 360 px the pH gauge, lag strip and wizard stack in one column with no horizontal overflow; the tons stepper keeps 44 px targets.
- Axe clean with the lime wizard open; the spreader chip reads `available` or `not available` as text.

## Player mental model and learnability

- **Prerequisites:** the student knows pH exists, that a crop has a comfortable band and that fertilizer works better when pH is right (`glossary.ts:776-789`).
- **Likely misconception:** spread lime and pH rises today. The lag strip must be visible before the load is committed, with the first-movement date.
- **First success:** line up the lime spreader, apply a recommended load and watch the pH gauge move after the lag.
- **Teaching order:** read the pH band, check the spreader, apply within the ceiling, wait out the lag, compare the nutrient panel.
- **Safe practice:** a field with no crop at risk this season so the lag can be observed without a harvest stake.

## Usability risks

- **Queuing a load with no spreader** - prevention: the spreader row is checked before the wizard will queue; recovery: `Hire contractor` or `Buy spreader` keeps the load ready.
- **Overshooting the pH ceiling** - prevention: the rate input caps at the ceiling and explains the wasted tons; recovery: the review shows the capped rate before confirmation.
- **Expecting a harvest credit too soon** - prevention: `Lime working - pH movement begins day N` on the field; recovery: the lag strip shows spread, first movement and settled dates.
- **The expected pH read as settled on the day of spreading** - prevention: it is a forecast with the lag date and an `estimate` label, with incorporation stated; recovery: after the lag the gauge shows the measured pH and the report attributes the change.
- **An untested field shown as needing lime** - prevention: `pH not tested` and a soil-test offer, no recommendation; recovery: the recommendation appears only once a measured pH exists.
- **Adding a lime kit to the wrong machine** - prevention: only spreader-capable machines are listed; recovery: the configure sheet names the machine and its attachment.

## Emotional experience and pacing

- **Before:** a sour field and a nagging sense that inputs are not paying off.
- **During:** patient planning - tons, spreader, cost, the wait.
- **After:** delayed gratification when next season's nutrient panel finally improves.
- **Peak and ending:** the pH gauge crossing into band is the peak; the harvest report crediting the change is the ending.

## Juice and feedback moments

- **Lime load queued** (level 1): the plan card appears with tons and cost, and the pH status reads `Lime working`; reduced motion: instant card; sound: none.
- **pH gauge enters band** (level 3, milestone): the gauge settles into the highlighted band after the lag; reduced motion: final value with the word `in band`; sound: none.
- **Spreader missing** (level 1): the chip is red with the two links; reduced motion: same; sound: none.

## Open questions

- Is the lag best taught by a countdown, a date, or a before/after nutrient panel?
- Should lime be purchasable in tons only, or also in acres covered, which students may find more intuitive?
- How do we show a rate capped at the ceiling without making the player feel scolded?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why lime is applied now but helps later.
- [ ] The pH band, recommendation, ceiling and lag are visible before the load is committed.
- [ ] A missing spreader is caught before the application is queued.
- [ ] Over-application past the ceiling is capped or warned with a reason.
- [ ] pH visibly moves after the lag and the nutrient panel reflects it.
- [ ] Cash and ton inventory move exactly once.
- [ ] Rejections leave the form and inventory intact.
- [ ] No raw tool name, JSON or spreader id appears on the lime surface; the field is chosen by name with its pH and the spreader by its name.
- [ ] Tons are bounded (recommendation band, hard cap at the ceiling), unit-labelled and defaulted, and the expected pH is labelled a forecast with its lag date.
- [ ] The review shows pH now, capped rate, tons, cost, expected pH and spreader status together, and a queued load ends in a receipt.
- [ ] An untested field shows `pH not tested` and no recommendation; a test names that behaviour.
- [ ] At 360 px the wizard has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The pH response curve, the lag length, the pH ceiling, `phQualityFactor` and the ton conversion are engine-owned (`soil.ts:715-754`; `soil-grading.ts:443-505`).
- Spreader capability and hopper capacity are equipment rules owned by the machinery seam (`field-work.ts:612`).
- Whether lime can be applied in any season or only in a window is an engine rule.
- A per-crop pH comfort band beyond the global 6.0-7.0 optimal band is a catalog/engine decision (`soil.ts:743`).
