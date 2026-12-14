# Lime-capable spreader - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-24-lime-capable-spreader.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Field desk LimeCard now shows kit state, lime tons on hand, a pH verdict, the engine's tonnage recommendation and expected pH delta, with `apply_lime` prefilled, but the lime planner/preview, freshness and inventory detail, next-season response card, lime log and AI cockpit lime view are still absent.

## What the prompt asks for

- Make soil pH and lime need visible and actionable: a pH map, a recommendation, and a clear "lime here" state.
- Teach that lime is slow and conditional: fresh lime, an acidic field and time to react; stale lime on a sweet field is wasted money.
- Make the `lime_spreader_kit` requirement obvious - a kit-less spreader cannot claim lime capacity.
- Show the expected pH change before tons are spent.
- Respect the 7-day acquisition lead and the trafficability window.
- Keep wear, service, breakdown, repair and lay-up on the same spreader asset page.
- Trace every application to pH and the next crop through a Lime Planner, pH gauge, kit card, lime inventory, next-season response card and lime log.
- Give the AI cockpit a lime job view: field choice, tonnage, expected versus actual pH, kit status and cost.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| pH per field, target band, "lime here" map | partial | no | no | LimeCard draws a gauge with a target marker and a verdict badge (`lime-card.tsx:320-334`, `129-149`); no band is drawn and no map layer consumes `ph`; Manual's FarmMap has no pH (`farm-map.tsx:74-105`), though the Crop desk reads pH and target through `phStatus` (`input-plan.ts:263-274`) |
| Tons recommendation and total tons | yes | no | no | `lime-card.tsx:336-345` renders `tonsPerAcre` and `totalTons` from the published advisory (`observe-alerts.ts:3504-3514`) |
| Expected pH delta before spend | partial | no | no | `lime-card.tsx:346-350` shows the full-rate delta; the confirm dialog has no delta and the tool returns it only after booking (`registry-work-order-lime.ts:201-207`, `250-259`) |
| Lime kit state and one-click fix | yes | partial | no | kit badge and tractor line (`lime-card.tsx:233-247`), `Add lime kit` button (`lime-card.tsx:362-377`); `MachineView.installedOptions` (`protocol.ts:2727-2728`); Manual reaches the generic configure form (`PlayScreen.tsx:805`) |
| Lime inventory and freshness | partial | no | no | tons on hand and `Buy lime` (`lime-card.tsx:248-262`); no freshness date or source; inventory aggregate is product/unit/quantity only (`observation.ts:4324-4362`); PlayScreen renders no inventory |
| Lime Planner: rate stepper, trafficability, hopper loads, cost | no | partial | no | `apply_lime` schema exposes tons, spreader and incorporation (`field-work.ts:613-643`); LimeCard has no stepper, trafficability, hopper-load or cost line |
| Pre-confirm warnings: stale, in-band, wet | partial | no | no | stale badge and in-band verdict (`lime-card.tsx:286-294`); sufficiency and staleness warnings are only in the booking result (`registry-work-order-lime.ts:210-237`); no wet/frozen line |
| 7-day lead visible and tracked | partial | no | no | shop lead (`shop-dialog.tsx:275-277`) and delivery ladder (`equipment-desk.tsx:877-880`); catalog lead is 7 days (`equipment.json:659`) |
| Spreader asset page: kit, condition, hours, service, tractor | partial | no | no | generic equipment dossier shows condition, hours, service, repair and winter lay-up (`equipment-desk.tsx:250-267`, `331-338`, `649-661`); kit state lives only in LimeCard, not on the asset page |
| Next-season response card | no | no | no | `limeStatusAtHarvest` is persisted (`crop-completion-harvest.ts:1460`) but never projected to a card |
| Lime log per field with pH response | no | no | no | no lime record projection; Records is an id index for forms (`records-dialog.tsx:48-50`) |
| `apply_lime` action with field/rate/spreader prefill | yes | yes | partial | action catalog (`action-catalog.ts:293-302`), prefill (`lime-card.tsx:152-171`), Manual schema form (`PlayScreen.tsx:805`), AI log lines (`AIScreen.tsx:184-190`) |
| AI lime job view: field, tons, expected vs actual, kit, cost | no | no | no | decision trace groups only tool names and error codes (`decision-trace.ts:194-215`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log, or present without the full decision context; no = absent.

## Gaps

- **The gauge has no band.** `MetricGauge` supports only a minimum and a target marker (`game-ui.tsx:151-170`); LimeCard passes `target` but not `bandMin`/`bandMax` (`lime-card.tsx:320-334`) even though the band is published (`observe-alerts.ts:3512`).
- **There is no pH map or field-card "lime here" chip.** The pH surfaces are the Field desk LimeCard (`field-desk.tsx:1242-1246`) and the Crop desk gauge (`crop-desk.tsx:974-993`); the field stand card prints pH as text only (`field-stand-card.tsx:323-330`).
- **The card's delta is not the delta a default booking gets.** LimeCard shows `expectedPhDelta` computed from the full recommended rate (`lime-card.tsx:346-350`; `observe-alerts.ts:3508-3518`), while `apply_lime` credits 30% unless incorporation is planned (`registry-work-order-lime.ts:176-207`).
- **In-band fields contradict themselves.** The badge says `In band - lime is unlikely to pay` while the line still says `t/ac recommended` and `Spread lime` stays enabled (`lime-card.tsx:276-281`, `336-345`); the observation test enshrines a positive in-band rate (`lime-advice-observation.test.ts:69-74`).
- **Disabled reasons are title-only.** The `Spread lime` button explains itself through `title` (`lime-card.tsx:301-308`), which keyboard and screen-reader users do not get reliably; at-ceiling collapses to `No lime rate is recommended`.
- **The kit fix is narrow.** `Add lime kit` always targets the first spreader (`lime-card.tsx:362-377`), shows no kit price (`machinery.ts:1305-1310`), and offers no buy/lease path when no spreader exists.
- **No pre-spend numbers.** Hopper loads are computed at booking (`registry-work-order-lime.ts:100-101`, `251-253`); hours, diesel, cash and the expected pH step have no preview payload before mutation.
- **No trafficability or work-window line**, although `trafficable` is already published (`observe.ts:1048`) and consumed by the field stand card (`field-stand-card.tsx:301-307`).
- **No lime freshness detail.** Only the stale boolean is shown (`observe-alerts.ts:3419-3434`; `lime-card.tsx:287-289`); the inventory aggregate carries no date or source (`observation.ts:4324-4362`).
- **No ending.** The next-season response card and lime log are absent; the persisted `limeStatusAtHarvest` (`crop-completion-harvest.ts:1460`) has no player-facing projection.
- **No AI lime view.** The cockpit can only show a tool name and error code in the decision trace (`decision-trace.ts:132-140`, `194-215`), not tonnage, expected versus actual pH, kit or cost.
- **Manual has no lime context.** The schema form is the whole surface (`PlayScreen.tsx:805`); pH, recommendation, kit state and inventory are not shown beside it.

## Proposed UX

- **Field row gauge:** draw the 6.0-7.0 target band, the target 6.8, the field marker and the numeric pH together, with the verdict badge; add the same band chip to the field stand card and a pH tint on the farm board tile.
- **Lime Planner dialog** opened by `Spread lime`: field picker sorted acidic first, rate stepper defaulting to the recommendation, an `Incorporate after spreading` switch that shows both the surface estimate and the incorporated estimate, and trafficability, lime freshness and lead-time lines.
- **Preview block before confirm:** `Tons`, `Hopper loads`, `Hours`, `Diesel`, `Cost`, `Expected pH 5.6 -> 6.2 est. (surface)` versus `-> 6.8 est. (incorporated)`, plus warning lines for stale lime, an in-band field and a wet window.
- **Kit card** on the spreader asset page and inside any refusal: `Lime kit not installed - $600` with one `Add lime kit` button prefilled through `configure_machine`; when no spreader exists, `Buy spreader` with the 7-day delivery date.
- **Lime inventory panel:** tons on hand, freshness date per lot, source and `Buy lime`; the stale chip turns amber with a `buy fresh` shortcut instead of the current destructive badge.
- **Next-season response card:** `Lime applied 12 t on day 104 - pH 5.6 -> 6.1 expected; re-test before the next application`.
- **Lime log per field:** date, tons, incorporation, pH before and after, and the observed next-season response.
- **AI cockpit lime group:** field, tons, kit state, expected versus actual pH and cost inside the decision trace.
- **Primary flow:** acidic field badge -> planner with band and rate -> preview with both deltas -> confirm -> inventory debited, date recorded, pH forecast moves -> response card next season.

## Data and server needs

- The read path already exists: `ph`, `limeStale`, `limeStatus` and `limeAdvice` are on the field observation (`observe.ts:1281-1305`; `observe-alerts.ts:3491-3522`; `observe-views.ts:3636`), and `installedOptions` is on `MachineView` (`observation.ts:3574-3581`; `protocol.ts:2727-2728`).
- Inventory already aggregates product, unit and quantity (`observation.ts:4324-4362`); it needs lime lot freshness and source fields for the inventory panel.
- Add a preview payload for `apply_lime` with rate, hopper loads, hours, diesel, cash and the surface/incorporated pH estimates, using `PreviewResult.details` (`protocol.ts:3844-3856`).
- Emit a lime application record per field for the log and the next-season response, reusing `field.lime` and `limeStatusAtHarvest` (`crop-completion-harvest.ts:1460`).
- Project the kit price and fitment beside `installedOptions` so the card does not hardcode catalog economics (`machinery.ts:1305-1310`).
- Include tool-result details in the cockpit trace, or a dedicated lime group, so tonnage, expected versus actual pH and cost are readable (`decision-trace.ts:132-140`).

## Accessibility

- The pH gauge already pairs a text label, a numeric value, a target marker and a badge verdict (`lime-card.tsx:284-335`); adding the band must keep the text equivalent `target 6.0-7.0`.
- Replace the `title`-only disabled reason with visible inline copy linked by `aria-describedby` (`lime-card.tsx:301-308`).
- All lime actions are real buttons and the action dialog traps focus (`action-dialog.tsx:65`); keep the planner keyboard-operable with the primary action after the preview.
- Reduced motion must remove any marker or number animation; the LimeCard is currently static, so the fallback is simply the final values.
- Units are shown for tons and acres (`lime-card.tsx:341-345`); the card should also explain pH as a scale with a target band, not just `moves pH toward the target`.
- The per-field list is semantic `ul`/`li`; a future lime log table needs headers and readable row heights.

## Player mental model and learnability

- **Prerequisites:** the student knows soil can be acidic or sweet and that crops prefer a pH band.
- **Likely misconception:** lime fixes a field instantly, or any field benefits. The card's copy says lime moves pH slowly and a surface pass credits less (`lime-card.tsx:264-267`), but the full-rate delta undercuts the lesson.
- **First success:** on an acidic field with a kitted spreader, press `Spread lime`, review the prefilled rate and confirm; after the pass completes the field shows its lime status badge (`lime-card.tsx:290-294`).
- **Teaching order:** verdict and band, tonnage, kit requirement, freshness, then lead time; today the kit and pH arrive together with no band.
- **Safe practice:** the engine refuses a missing kit or spreader before any inventory or ledger mutation (`registry-work-order-lime.ts:157-167`), and stale or in-band warnings are visible before confirm.

## Usability risks

- **Trusting the delta (trust)** - prevention: label the surface and incorporated estimates side by side; recovery: show the actual credited delta in the booking result.
- **Spreading on an in-band field** - prevention: suppress the recommendation or reword it when the verdict is in-band; recovery: point to the most acidic field.
- **Missing the lime kit** - prevention: kit state, price and fitment on the spreader page; recovery: the refusal carries the prefilled `Add lime kit` action.
- **Using stale lime** - prevention: an amber freshness chip with a date and `buy fresh`; recovery: the inventory panel shows the lot date.
- **No lime on hand** - prevention: show tons against the recommended total; recovery: `Buy lime` is beside the spread button.
- **Disabled button with no visible reason** - prevention: inline reason text; recovery: the reason names the next action.

## Emotional experience and pacing

- **Before:** diagnosis - the acidic badge and low marker make the sour field legible.
- **During:** measured spreading with a prefilled rate, but the generic dialog hides the hopper, cost and incorporation choice.
- **After:** patient hope - a lime status badge appears, yet nothing carries the story to next season.
- **Peak and ending:** the delta line is the peak; the missing response card is the missing ending. Remove the waste of liming a sweet field.

## Juice and feedback moments

- **Lime applies** (level 2): the tons badge settles down and the pH marker eases toward the expected value; reduced motion: final values; sound: spreader fan, opt-in.
- **pH verdict updates** (level 1): the badge crossfades from `Acidic` to `In band`; reduced motion: instant; sound: none.
- **Kit required** (level 1): the `Add lime kit` button gets a single focus ring; reduced motion: same; sound: none.
- **Stale lime warning** (level 1): the freshness chip turns amber once; reduced motion: same; sound: none.

## Open questions

- Should incorporation default on, or should the card show both deltas until the student chooses?
- Is an in-band field intentionally spreadable, or should the action be warned harder than a badge?
- Will a student see the pH response in the same playthrough, or does it need a season-end recap to land?
- Is the kit requirement memorable, or does it read as arbitrary friction without a price and a reason on screen?

## Acceptance criteria

- [ ] A student can lime a deficient field without reading JSON or a tool name.
- [ ] The pH gauge draws the target band and keeps a text verdict, never color alone.
- [ ] The recommendation defaults the rate and the card distinguishes surface credit from incorporation.
- [ ] The kit requirement is explained, priced and fixable in one click.
- [ ] Stale lime and an in-band field produce plain pre-confirm warnings.
- [ ] The 7-day lead is visible before purchase and tracked after.
- [ ] The preview shows tons, hopper loads, hours, diesel, cash and expected pH before confirm.
- [ ] Lime tons, hours, diesel and cash change exactly once.
- [ ] The lime log and next-season pH response are inspectable.
- [ ] Retrying a rejected job does not double-charge or double-apply.
- [ ] The AI cockpit shows a lime job's field, tons, kit, expected versus actual pH and cost.
- [ ] Every expensive or irreversible action has a preview and a confirmation.

## Core dependencies (out of scope)

- The pH buffering, lime dissolution, crop-response and staleness math are engine-owned.
- Hopper capacity is a modeled 400 kg weight (`registry-work-order-lime.ts:22`); whether it caps per-pass tonnage is engine-dependent, and the UI must not draw a fill bar that pretends it binds.
- Whether sufficiency or staleness is a hard booking gate is engine-dependent; only the pH ceiling is enforced today (`registry-work-order-lime.ts:169-174`), so the UI warns rather than promising a block.
- Working width 12.2 m, the 75 hp tractor requirement, kit terms and the 7-day lead come from the catalog (`equipment.json:636-662`).
- Repair quotes, downtime and auction economics are engine numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: dealer browser/compare, machine identity page, calibration state, structure detail, loader bay, work-order receipt.
- **Still open** (this report's own Gaps):
  - **The gauge has no band.** `MetricGauge` supports only a minimum and a target marker (`game-ui.tsx:151-170`); LimeCard passes `target` but not `bandMin`/`bandMax` (`lime-card.tsx:320-334`) even though the band is published (`observe-alerts.ts:3512`). - _core-blocked_ (partial plan: Needs core work - soil pH projection)
  - **There is no pH map or field-card "lime here" chip.** The pH surfaces are the Field desk LimeCard (`field-desk.tsx:1242-1246`) and the Crop desk gauge (`crop-desk.tsx:974-993`); the field stand card prints pH as text only (`field-stand-card.tsx:323-330`). - _core-blocked_ (partial plan: Needs core work - soil pH projection)
  - **The card's delta is not the delta a default booking gets.** LimeCard shows `expectedPhDelta` computed from the full recommended rate (`lime-card.tsx:346-350`; `observe-alerts.ts:3508-3518`), while `apply_lime` credits 30% unless incorporation is planned (`registry-work-order-lime.ts:176-207`). - _core-blocked_ (partial plan: Needs core work - soil pH projection)
  - **In-band fields contradict themselves.** The badge says `In band - lime is unlikely to pay` while the line still says `t/ac recommended` and `Spread lime` stays enabled (`lime-card.tsx:276-281`, `336-345`); the observation test enshrines a positive in-band rate (`lime-advice-observation.test.ts:69-74`). - _core-blocked_ (partial plan: Needs core work - soil pH projection)
  - **Disabled reasons are title-only.** The `Spread lime` button explains itself through `title` (`lime-card.tsx:301-308`), which keyboard and screen-reader users do not get reliably; at-ceiling collapses to `No lime rate is recommended`. - still open
  - **The kit fix is narrow.** `Add lime kit` always targets the first spreader (`lime-card.tsx:362-377`), shows no kit price (`machinery.ts:1305-1310`), and offers no buy/lease path when no spreader exists. - still open
  - **No pre-spend numbers.** Hopper loads are computed at booking (`registry-work-order-lime.ts:100-101`, `251-253`); hours, diesel, cash and the expected pH step have no preview payload before mutation. - still open
  - **No trafficability or work-window line**, although `trafficable` is already published (`observe.ts:1048`) and consumed by the field stand card (`field-stand-card.tsx:301-307`). - still open
  - **No lime freshness detail.** Only the stale boolean is shown (`observe-alerts.ts:3419-3434`; `lime-card.tsx:287-289`); the inventory aggregate carries no date or source (`observation.ts:4324-4362`). - still open
  - **No ending.** The next-season response card and lime log are absent; the persisted `limeStatusAtHarvest` (`crop-completion-harvest.ts:1460`) has no player-facing projection. - still open
  - **No AI lime view.** The cockpit can only show a tool name and error code in the decision trace (`decision-trace.ts:132-140`, `194-215`), not tonnage, expected versus actual pH, kit or cost. - still open
  - **Manual has no lime context.** The schema form is the whole surface (`PlayScreen.tsx:805`); pH, recommendation, kit state and inventory are not shown beside it. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
