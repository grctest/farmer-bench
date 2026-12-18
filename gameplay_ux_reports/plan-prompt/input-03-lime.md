# Lime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-03-lime.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Lime has the game's strongest single-input surface: a dedicated `Lime` card reads the engine's per-field `limeAdvice` and shows pH, a target band, a plain `Acidic / In band / At ceiling` verdict, a tons/acre recommendation with an expected-pH estimate, a lime-kit state on the spreader, tons on hand, a `Buy lime` shortcut and a `Spread lime` button that prefills field, rate and spreader (`src/_astro/src/components/game/lime-card.tsx:50-90`, `:130-150`, `:208-381`). A `Soil pH` section separately renders each field's pH gauge, target and lag note (`src/_astro/src/components/game/crop-desk.tsx:979-1005`). What is missing is the decision-critical remainder: no lag timeline or movement date, no incorporation control in the lime form, no ceiling cap on the rate input, no lime price on the card, no hopper pre-check, and no gathering of pH/rate/cost/expected-pH/spreader into one deal block. The AI cockpit cannot carry a pH path because trace rows are tool-name groups only (`src/_astro/src/game/decision-trace.ts:73`).

## What the prompt asks for

- Show field pH against the crop's comfortable band and explain why it matters in plain language.
- Let the player buy lime in tons, line up a lime-capable spreader and apply at a chosen rate.
- Make the lag honest: pH moves over time, not on the day of spreading; the card says when movement begins.
- Cap the benefit: more lime is not better; the pH ceiling is shown and respected.
- Show the payoff: better pH -> better nutrient availability -> better yield and quality.
- Guided Farm: a `Soil pH` card in the field drawer, a `Lime recommended` suggestion, a spreader-requirement chip and a lime application card in the plan queue.
- Manual: `More tools` -> `Nutrients` -> `Apply lime`, a spreader-kit check and a ton inventory panel.
- AI cockpit: a soil timeline with pH, lime applications and the model's reason.
- A bounded tons/acre stepper (`t/ac` or `t/ha` chip), defaulted at the recommendation, hard-capped at the ceiling; the field picker shows its pH, and the spreader row picks an available machine rather than a capability id.
- A pH gauge with the crop band and `low / in band / high`; a lime card with recommendation, price, ceiling, lag and `Spread by Day 40`; a lag timeline; a spreader chip with hire/buy links; history; an empty state.
- Before-commit totals, cost, expected pH, lag and spreader state; on-apply journal and plan card; while-waiting copy; after-lag gauge movement and a field delta; warnings; an in-dialog receipt.
- Tutorials, later layers (zone lime, two-season plan, `Soil steward` badge), specific failures, crew/automation, and the AI's rate and timing choice with its expected pH path.
- Accessibility: pH number plus word, tons with units, a text lag timeline, keyboard wizard, reduced motion, 360 px stacking, clean axe and a spreader chip announced as available or not.

## Current UX support

Legend: yes = a working player surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| pH against a band | partial | partial | no | `LimeFieldRow` carries `ph`, `targetPh`, `bandMin`, `bandMax`, `status` (`lime-card.tsx:13-27`); `MetricGauge` targets `targetPh` (`:322-335`); crop band also printed as `best low–high` (`crop-desk.tsx:957-966`) |
| Why pH matters in plain words | partial | partial | no | Card note "moves pH toward the target slowly; a surface pass credits less than incorporation" (`lime-card.tsx:265-268`); `lime moves pH toward N; above it lime is wasted` (`crop-desk.tsx:963-965`); glossary (`glossary.ts:777-797`) |
| Recommendation | yes | yes | no | Engine advice `tonsPerAcre`, `totalTons`, `expectedPh`, `expectedPhDelta` read per field (`lime-card.tsx:56-66`); card prints `N t/ac recommended · N t over N ac` (`:337-352`) |
| Ceiling shown / respected | partial | partial | no | `At ceiling - cannot lime` verdict and `canSpread` guard (`lime-card.tsx:137-149`, `:277-282`); rate field is `min 0, step 0.1` with no max (`action-fields.ts:586-589`) |
| Lag made honest | partial | partial | no | `phStatus` builds a lag/ceiling/lime-status note (`input-plan.ts:264-353`); `Soil pH` renders `lagNote` text (`crop-desk.tsx:998-1000`); card shows `Lime <status>` badge (`lime-card.tsx:291-295`) |
| Spreader requirement | yes | partial | no | Kit badge `No lime kit installed` / `Lime kit · name` with tractor and calibration stamps (`lime-card.tsx:92-115`, `:232-248`); disabled reason "Add the lime kit to a spreader first" (`:301-309`) |
| Hire or buy a spreader | partial | partial | no | `Add lime kit to {firstSpreader.name}` opens `configure_machine` (`lime-card.tsx:222-224`, `:363-378`); no contractor/hire shortcut |
| Buy lime | yes | yes | no | `Buy lime` prefills `order_input` with product `lime`, qty 1 (`lime-card.tsx:174-188`, `:250-263`); tons on hand from inventory (`:117-127`) |
| Apply lime | yes | yes | partial | `apply_lime` action with `tonsPerAcre` + optional `spreaderId` (`action-catalog.ts:335-346`; `action-fields.ts:586-589`); card prefills field, rate and first kitted spreader (`lime-card.tsx:152-172`, `:296-319`) |
| Incorporation choice | no | partial | no | "surface pass credits less than incorporation" is stated (`lime-card.tsx:266-267`) but `incorporation_planned` belongs to `fertilise_field`, not lime (`action-fields.ts:578-589`) |
| Price on the card | no | partial | no | No `$/t` on `LimeCard`; Shop row shows `priceCents/unit` and stock (`shop-dialog.tsx:78-106`) |
| Hopper capacity / split loads | no | partial | no | No pre-check; engine lets the tool report loads after the call; form has only tons + spreader (`action-fields.ts:586-589`) |
| Lag timeline (dated nodes) | no | no | no | `Timeline` primitive exists (`game-ui.tsx:824`) but lime surfaces use only text and a badge (`lime-card.tsx:291-295`; `crop-desk.tsx:998-1000`) |
| History | partial | partial | partial | Generic journal/records (`journal-panel.tsx`, `records-dialog.tsx`); no per-field lime history card |
| Empty state (`No lime in the shed`) | partial | partial | no | `No field reports soil pH yet` / `No pH reported - run a soil test` (`lime-card.tsx:269-272`, `:134-135`); no ton-empty state |
| Warnings | partial | partial | no | Verdict words, `Lime stale` badge and disabled-title reasons (`lime-card.tsx:287-309`); no "load waits" or "won't move before harvest" copy |
| In-dialog receipt | partial | partial | no | Shared `ReceiptStage` with settled details (`action-dialog.tsx:115`, `:1043-1083`); no lime-specific pH-by-date line |
| Deal before commitment | partial | partial | no | Generic deal lines (`action-summary.ts`); pH now, capped rate, cost, expected pH and spreader are not gathered |
| Untested field | yes | yes | no | `No pH reported - run a soil test` verdict, no recommendation (`lime-card.tsx:134-135`) |
| AI rate/timing with pH path | no | no | partial | `apply_lime` grouped under `crops` only (`decision-trace.ts:73`); AI screen is a log (`AIScreen.tsx`) |

## Gaps

- **Expected pH assumes full incorporation.** The card prints `pH N -> M (est. +D)` (`lime-card.tsx:347-352`) from the engine's advice, while its own note says a surface pass credits less (`lime-card.tsx:266-267`). The number needs an `assumes incorporated` label or both curves.
- **No incorporation control in the lime form.** `incorporation_planned` is wired to `fertilise_field` only (`action-fields.ts:578-585`); `apply_lime` exposes only `tonsPerAcre` and `spreaderId` (`:586-589`).
- **The lag is a word, not a plan.** `phStatus` joins lag/ceiling/status text (`input-plan.ts:311-346`) and the card renders a status badge (`lime-card.tsx:291-295`); no `Spread -> first movement -> settled` strip despite the `Timeline` primitive (`game-ui.tsx:824`).
- **No ceiling cap in the input.** `tonsPerAcre` is `min 0, step 0.1` (`action-fields.ts:587`); the engine's ceiling is enforced only after submission. The card disables at `At ceiling` (`lime-card.tsx:277-282`) but a sub-ceiling field can still be over-typed.
- **No price or cost preview on the card.** Lime `$/t` exists only in the Shop (`shop-dialog.tsx:88-97`); the card never multiplies tons by price.
- **Spreader row is every machine, not lime-capable ones.** `limeSpreaderRows` maps all machines; `hasKit` is an installed-option test (`lime-card.tsx:92-115`), and the configure button targets `spreaders[0]` (`:225`, `:363-378`) with no capability filter.
- **Tons on hand is a strict match.** `limeTonsOnHand` requires `productId === 'lime' && unit === 't'` (`lime-card.tsx:117-127`); a differently named or unit-ed lot reads as 0 and disables spreading.
- **No hopper pre-check or split-load offer.** The form has no capacity field (`action-fields.ts:586-589`).
- **Crop-specific comfort band is not used by the card.** The card uses `targetPh`/`bandMin`/`bandMax` from the engine (`lime-card.tsx:56-66`); crop pH factor is per crop in the nutrient view (`input-plan.ts:444-484`) but not linked to the gauge.
- **AI trace has no rate or pH path.** `decision-trace.ts:73` groups `apply_lime` under `crops` with no detail payload; the cockpit cannot show the model's expected pH.

## Proposed UX

- **`Soil pH` card per field (Crop desk, beside the Lime card):** pH number with the engine band shaded and the word `low / in band / high`; `Lime recommended N t/ac · $X/t · ≈$Y` with `Spread by day D to affect this crop`; `Ceiling N - above it lime is wasted`; and `pH begins moving N days after incorporation` when pending. Reuse `MetricGauge` (`game-ui.tsx:138`) and `NotPublished` (`:213`) for missing values.
- **Lag strip:** three dated nodes `Spread day D -> First movement day D+N -> Settled day D+M`, current node marked, using the existing `Timeline` primitive (`game-ui.tsx:824`) plus plain text and dates.
- **Rate step:** bounded stepper `t/ac`/`t/ha` (per unit setting), defaulted at the recommendation, hard-capped at the ceiling with `Capped at the pH ceiling - extra lime is wasted`, and an `Incorporate after spreading` checkbox that switches the expected-pH line from surface to incorporated estimate.
- **Spreader row:** only lime-capable machines, each with kit and calibration stamp; if none, `No lime spreader` with `Hire contractor` / `Buy spreader` links routed through the existing `configure_machine` and `hire_contractor` actions, keeping the load ready.
- **Review block / deal before commitment:** pH now, capped rate, tons, cost, expected pH by the movement date (labelled `estimate`), spreader used and hopper loads together in one `PreviewPanel` (`game-flows.tsx`) inside the `ActionDialog` (`action-dialog.tsx:115`).
- **Receipt:** field, tons, cost, expected pH by a future day, spreader and `Lime another field` / `Done` via `ReceiptStage` (`action-dialog.tsx:1043`).
- **Warnings / empty states:** `No lime spreader available - hire one or your load waits`, `This field will not move before harvest`, `No lime in the shed` with `Buy`, `pH not tested` with a soil-test shortcut.
- **Modes:** Guided Farm gets the card, suggestion and lag strip; Manual gets the same form through `More tools` -> `Nutrients` -> `Apply lime` (tool index at `tool-index-dialog.tsx`) with units and a ton panel; the AI cockpit gets a `Soil` trace group with tons, spreader and the expected pH path the model saw (`decision-trace-panel.tsx`).
- **Plan queue / journal / inbox:** the queued load appears in `PlanTray` (`plan-tray.tsx:15`), posts a `journal-panel.tsx` line, and an `inbox-card.tsx:36` notice carries the movement date.

## Data and server needs

- Publish lime `$/t` with `limeAdvice`, or read `context.products` in the card (`shop-dialog.tsx:236-255`).
- Publish a movement date or lag days per field in `limeAdvice` (today only `lagNote` text exists, `input-plan.ts:311-346`).
- Publish the crop-specific pH band beside the global values (`input-plan.ts:444-484`).
- Expose `incorporation_planned` on the lime action (`action-fields.ts:578-589`) and surface a preview field for hopper capacity/loads.
- Cap `tonsPerAcre` in the form at the ceiling the advice already computes (`lime-card.tsx:137-149`).
- Filter spreader options to lime-capable machines and annotate kit/calibration (`lime-card.tsx:92-115`).
- Normalize lime inventory units or read the actual lot unit (`lime-card.tsx:117-127`).
- Project `limeAdvice`, field pH and lime status from the engine's observation desk (`src/_elysia/app/src/sessions/observation.ts:5353-5370`); these are engine-owned values, not invented UI numbers.

## Accessibility

- pH is a number plus a word; `MetricGauge` carries a label (`game-ui.tsx:138`) and the card badge text is the verdict (`lime-card.tsx:130-150`), never colour alone.
- Tons carry `t/ac` or `t/ha` per the setting (`action-fields.ts:587`); the price line carries `$/t`.
- The lag timeline is readable as dates and plain text under the strip.
- The wizard is keyboard-complete with focus return: `ActionDialog` traps focus (`action-dialog.tsx:76`, `:284`) and guards Escape when dirty (`:264`).
- Reduced motion removes any gauge sweep and shows the settled value (`hooks/use-reduced-motion.ts`).
- At 360 px gauge, strip and wizard stack in one column with no horizontal overflow; the tons stepper keeps 44 px targets.
- Axe clean with the lime wizard open; the spreader chip reads `available`/`not available` as text and the disabled `Spread lime` button exposes its `title` reason (`lime-card.tsx:301-309`).

## Player mental model and learnability

- **Prerequisites:** the student knows pH exists, that a crop has a comfortable band and that fertilizer works better when pH is right (`glossary.ts:777-797`).
- **Likely misconception:** spread lime and pH rises today. The lag strip must be visible before the load is committed, with a first-movement date.
- **First success:** line up the spreader kit, apply a recommended load and watch the pH gauge move after the lag.
- **Teaching order:** read the band, check the spreader, apply within the ceiling, wait out the lag, compare the nutrient panel (`crop-desk.tsx:858-972`).
- **Safe practice:** a field with no crop at risk this season, so the lag can be observed without a harvest stake.

## Usability risks

- **Queuing a load with no spreader** - prevention: the kit badge and `canSpread` guard block the button (`lime-card.tsx:232-248`, `:277-282`); recovery: `Hire contractor` / `Buy spreader` keeps the load ready.
- **Overshooting the ceiling** - prevention: cap the rate input and explain wasted tons; recovery: the review shows the capped rate before confirmation (`lime-card.tsx:137-149`).
- **Expecting a harvest credit too soon** - prevention: while-waiting copy and lag strip; recovery: dated nodes explain spread, first movement, settled.
- **Expected pH read as settled on spread day** - prevention: label `estimate` plus incorporation assumption and lag date; recovery: after the lag the measured pH and a report line attribute the change.
- **Untested field shown as needing lime** - prevention: `No pH reported - run a soil test` and no recommendation (`lime-card.tsx:134-135`); recovery: recommendation appears only with a measured pH.
- **Adding a lime kit to the wrong machine** - prevention: list only spreader-capable machines; recovery: the configure sheet names the machine and its attachment (`lime-card.tsx:191-205`).

## Emotional experience and pacing

- **Before:** a sour field and a nagging sense that inputs are not paying off.
- **During:** patient planning - tons, spreader, cost and the wait.
- **After:** delayed gratification when the nutrient panel finally improves (`crop-desk.tsx:911-919`).
- **Peak and ending:** the pH gauge crossing into band is the peak; the harvest report crediting the change is the ending.
- **Feeling to remove:** the jolt of a surprise lag or a silently wasted load.

## Juice and feedback moments

- **Lime load queued** (level 1): the plan-queue card appears with tons and cost and the pH status reads `Lime working`; reduced motion: instant card; sound: none.
- **pH gauge enters band** (level 3, milestone): the gauge settles into the highlighted band after the lag; reduced motion: final value with the word `in band`; sound: none.
- **Spreader missing** (level 1): the chip shows text and two links; reduced motion: same; sound: none.

## Open questions

- Is the lag best taught by a countdown (`Clock`, `game-ui.tsx:752`), a date, or a before/after nutrient panel?
- Should lime be purchasable in tons only, or also in acres covered, which students may find more intuitive?
- How do we show a rate capped at the ceiling without making the player feel scolded?

## Acceptance criteria

- [ ] A student can complete the task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:115`).
- [ ] The result is visible in the journal/inbox and inspectable (`journal-panel.tsx`, `inbox-card.tsx:36`).
- [ ] A student can explain why lime is applied now but helps later.
- [ ] The pH band, recommendation, ceiling and lag are visible before the load is committed.
- [ ] A missing spreader is caught before the application is queued (`lime-card.tsx:277-282`).
- [ ] Over-application past the ceiling is capped or warned with a reason.
- [ ] pH visibly moves after the lag and the nutrient panel reflects it.
- [ ] Cash and ton inventory move exactly once.
- [ ] Rejections leave the form and inventory intact.
- [ ] No raw tool name, JSON or spreader id appears; field and spreader are chosen by name (`entity-options.ts:183`).
- [ ] Tons are bounded, unit-labelled and defaulted, and expected pH is labelled a forecast with its lag date.
- [ ] The review shows pH now, capped rate, tons, cost, expected pH and spreader together, and a queued load ends in a receipt.
- [ ] An untested field shows `pH not tested` and no recommendation; at 360 px the wizard has no horizontal overflow and axe is clean.

## Core dependencies (out of scope)

- The pH response curve, lag length, pH ceiling, `phQualityFactor` and ton conversion are engine-owned; the UI only publishes `limeAdvice`.
- Spreader capability and hopper capacity are machinery-seam rules; hire/contractor availability is a catalog decision.
- Whether lime can be applied in any season or only in a window is an engine rule.
- A per-crop comfort band beyond the published band is a catalog/engine decision (`input-plan.ts:444-484`).
