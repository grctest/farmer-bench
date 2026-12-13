# Lime-capable spreader - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-24-lime-capable-spreader.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Needs core work** - `Apply lime` exists as a first-class action and the engine enforces the spreader-kit gate, but the dashboard never receives soil pH, has no lime recommendation, kit state, lime inventory or expected pH delta, so the player cannot see the problem, the fix or the reason a job was refused.

## What the prompt asks for

- Make soil pH and lime need visible and actionable: pH map, recommendation, a clear "lime here" state.
- Teach that lime is slow and conditional: fresh lime, an acidic field and time to react; stale lime on a sweet field is wasted money.
- Make the `lime_spreader_kit` requirement obvious - a kit-less spreader cannot claim lime capacity.
- Show the expected pH change before tons are spent.
- Respect the 7-day acquisition lead and the trafficability window.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Trace every application to pH and the next crop.
- Provide a Lime Planner, pH gauge, kit card, lime inventory, next-season response card and a lime log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| pH map, target band, lime-needed state | partial | partial | no | `Soil pH` section renders a gauge, target text and lag note (`crop-desk.tsx:388-398`) from `phStatus` (`input-plan.ts:263-350`); but the field projection publishes no pH key (`observe-views.ts:2729-2750`), so it reads "No pH reported" |
| Tons recommendation | no | no | no | `limeRecommendationTonsPerAcre` is engine-only (`soil-variable-rate.ts:153-190`; `registry-work-order-lime.ts:396`); nothing is projected |
| Expected pH delta before spend | no | no | no | Computed after the order is created (`registry-work-order-lime.ts:180-198`) and returned as a result detail, not a preview |
| Lime kit state and one-click fix | no | no | no | Refusal is an error code (`LIME_SPREADER_REQUIRED`, `registry-work-order-lime.ts:113-167`); the kit is a factory option (`machinery-configure.ts:37-42`); `MachineView` has no option field (`protocol.ts:1017-1063`) |
| 7-day lead visible and tracked | partial | partial | no | Delivery window on the machine dossier (`equipment-desk.tsx:901-931`); catalog lead is 7 days (`equipment.json:658`) |
| Lime inventory | partial | partial | no | Lime appears as an input product (`market-desk.tsx:100`) and in generic inventory; no tons-on-hand or freshness panel |
| `apply_lime` action with field/rate | yes | partial | partial | `lime` action -> `apply_lime` (`action-catalog.ts:171-179`); Manual reaches it through the generic tool form (`field-work.ts:607-640`) |
| Spreader asset page (condition, hours, service, kit, tractor) | partial | partial | partial | Generic dossier (`equipment-desk.tsx:758-1261`); no kit or lime-specific line |
| Lime log and pH response | no | no | no | Records is a generic id index (`records-dialog.tsx:38-60`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The pH signal never reaches the screen.** `phStatus` is ready to read `soil.ph` or `phStatus` (`input-plan.ts:269`), but the field view carries neither, so the central gauge is permanently empty; this is a projection gap, not a styling gap.
- **The gauge cannot show a target band.** It is a bare `MetricGauge label="pH" max={14}` (`crop-desk.tsx:392`), so even when pH exists, 5.6 versus a 6.8 target is a few pixels of arc; the target is only a text line.
- **No "lime here" verdict.** Nothing maps pH plus target to `Acidic - lime will help`, `In band - skip` or `At ceiling - cannot lime`.
- **The kit gate is discovered by failure.** The refusal arrives after a full form submission (`registry-work-order-lime.ts:160-167`), and the fix (`configure_machine` with `lime_spreader_kit`) is buried in a generic options list.
- **The tons number is missing.** The engine can compute it from the VRA target of 6.8 (`registry-work-order-lime.ts:25`, `396`), but the player types a rate blind, bounded only by the schema maximum of 10 t/ac (`field-work.ts:615-621`).
- **Incorporation is a hidden toggle with a 3x effect.** The boolean lives under `More options` and the engine credits only ~30% of the pH correction without it (`registry-work-order-lime.ts:180-186`).
- **Warnings arrive after the booking.** Sufficiency (`pH >= 6`) and staleness are advisory result text (`registry-work-order-lime.ts:200-220`), not pre-confirm lines.
- **No lime inventory or freshness surface**, no hopper-load display (`LIME_HOPPER_CAPACITY_KG`, `registry-work-order-lime.ts:22`), and no lime log.

## Proposed UX

- **Lime card** on the field: a banded pH gauge with the field marker, the target band 6.0-7.0, and a plain verdict - `Acidic - lime will help` / `In band - skip` / `Too fresh - wait` / `At ceiling - cannot lime`.
- **Lime Planner** dialog: field picker showing pH, target, recommended tons, trafficability and lime freshness; a rate stepper pre-set to the recommendation; an `Incorporate after spreading` toggle with the sentence `Surface pass credits ~30% of the pH change; incorporation credits the full rate`.
- **Preview block** before confirm: `Tons`, `Hopper loads`, `Hours`, `Diesel`, `Cost`, `Expected pH 5.6 -> 6.2 est.` and warning lines for stale lime, an already-sufficient field or a wet field.
- **Kit card** in the spreader asset page and inside any refusal: `Lime kit not installed` with one button, `Add lime kit`, that opens the configure form prefilled.
- **Lime inventory panel**: tons on hand, freshness date, source and `Buy lime`.
- **Lead-time line**: `Spreader arrives day 9` on the shop and holdings, with a contractor alternative when one exists.
- **Next-season response card**: `Lime applied 12 t on day 104 - pH response expected next season`.
- **Records:** a lime log per field with tons, date, incorporation and pH response.
- **Primary flow:** field card `pH 5.6 - below target` -> planner -> rate and incorporation -> preview with expected delta -> confirm -> inventory debited, field records the date, pH forecast moves -> next-season card.
- **AI cockpit:** a lime group in the decision trace with field, tons, kit status, expected versus actual pH and cost (`decision-trace-panel.tsx:190-200`).

## Data and server needs

- Publish `ph` (and the target band) in the field observation built by `projectFieldBlocks` (`observe-views.ts:2729-2750`); `phStatus` already understands `soil.ph` and `phStatus` (`input-plan.ts:263-350`).
- Publish a per-field lime recommendation in t/ac, or the target plus buffer the UI can show, from `limeRecommendationTonsPerAcre` (`soil-variable-rate.ts:153-190`).
- Move the expected pH delta into preview details before mutation (`registry-work-order-lime.ts:180-198`; `PreviewResult.details` in `protocol.ts:1240-1248`).
- Add a lime slice to `DeskViews` carrying spreader kit state, lime tons, freshness and delivery date (`protocol.ts:944-996`).
- Extend `MachineView` with installed factory options so the kit is readable without attempting a job (`protocol.ts:1017-1063`).
- Surface the hopper-load count and the hard pH ceiling reason in the typed response, not only as error data.
- Emit a typed lime application record for the log.

## Accessibility

- The pH gauge uses labeled bands, a text verdict and a numeric marker - never color alone; the target band is drawn, not only written.
- The planner is fully keyboard operable; the kit card is a single focus target and the primary action follows the preview.
- Reduced motion removes the gauge marker animation; the text verdict is identical.
- Units shown everywhere: t, ac, h, L, hp, m; pH explained as a scale with a target band; money with separators.
- Inventory and log tables have headers and readable row heights.

## Player mental model and learnability

- **Prerequisites:** the student knows soil can be acidic or sweet and that crops prefer a pH band.
- **Likely misconception:** lime fixes a field instantly, or any field benefits. Lime is slow, needs a genuinely acidic field, and stale lime reacts poorly, so the gauge must show the band before tons are spent.
- **First success:** lime one deficient field at the guided rate and see the pH forecast move and the date recorded.
- **Teaching order:** the pH gauge and target band, the tons recommendation, the lime kit requirement, lime freshness, then lead time.
- **Safe practice:** a rejected job does not double-apply or double-charge, and stale-lime or sufficient-field warnings appear before confirm.

## Usability risks

- **Spreading on a field already in band** - prevention: `In band - lime is unlikely to pay` before confirm; recovery: the planner suggests a different field.
- **Missing the lime kit** - prevention: the kit state is shown on the spreader and the refusal contains the one-click fix; recovery: `Add lime kit` inside the refusal.
- **Using stale lime** - prevention: an amber freshness chip with `buy fresh`; recovery: the inventory panel shows the freshness date.
- **Trusting the gauge without pH (trust)** - prevention: the empty state says `No pH reported - run a soil test`; recovery: the soil-test action is linked, never a fake number.

## Emotional experience and pacing

- **Before:** diagnosis - the crop is telling you the soil is sour.
- **During:** measured, intentional spreading with a visible rate and delta.
- **After:** patient hope - the response comes next season.
- **Peak and ending:** the expected pH delta settling in the preview is the peak; the next-season response card is the ending. Remove the waste of liming a sweet field.

## Juice and feedback moments

- **Lime applies** (level 2): the tons counter falls and the pH marker nudges toward the band; reduced motion: final marker; sound: spreader fan, opt-in.
- **pH verdict updates** (level 1): the marker and verdict text change; reduced motion: same; sound: none.
- **Kit required card** (level 1): the one-click kit action is highlighted; reduced motion: same; sound: none.
- **Stale lime warning** (level 1): the freshness chip turns amber; reduced motion: same; sound: none.

## Open questions

- How quickly does pH respond, and will a student see the benefit in the same playthrough?
- Is the lime kit requirement memorable, or does it feel like arbitrary friction?
- Should the spreader serve other products too, and does that confuse lime?

## Acceptance criteria

- [ ] A student can lime a deficient field without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Soil pH and the target band are visible before any lime is purchased.
- [ ] The tons recommendation is shown and the rate defaults to it.
- [ ] The kit requirement is explained and fixable in one click.
- [ ] The expected pH delta and the incorporation effect are shown before tons are spent.
- [ ] Stale lime and an already-sufficient field produce plain pre-confirm warnings.
- [ ] The 7-day lead is visible before purchase and tracked after.
- [ ] Lime tons, hours, diesel and cash change exactly once.
- [ ] The lime log and pH response are inspectable.
- [ ] Retrying a rejected job does not double-charge or double-apply.

## Core dependencies (out of scope)

- The pH buffering, lime dissolution, crop-response and staleness math are engine-owned.
- Hopper capacity is a modeled weight; whether it caps per-pass tonnage is engine-dependent, and the UI must not draw a fill bar that pretends it binds.
- Whether pH sufficiency or lime staleness is a hard booking gate is engine-dependent; the UI warns rather than promising a block it cannot enforce.
- Working width, tractor requirement, kit terms and lead time come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
