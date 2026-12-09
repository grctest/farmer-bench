# Lime-capable spreader - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-24-lime-capable-spreader.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - Apply lime is a Guided chore with a real schema, but kit state, the pH gauge, lime inventory/freshness and the expected pH delta are not surfaced anywhere.

## What the prompt asks for

- Make soil pH and lime need visible and actionable: a pH map, a recommendation and a clear "lime here" state.
- Teach that lime is slow and conditional: fresh lime, an acidic field and time to react; stale lime on a high-pH field is money wasted.
- Make the `lime_spreader_kit` requirement obvious: a kit-less spreader cannot claim lime capacity.
- Show the expected pH change before tons are spent.
- Respect the 7-day acquisition lead and the trafficability window.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Keep every application traceable to pH and the next crop.
- Provide a "Lime needed" card, Lime Planner, kit-required card, next-season pH response card, pH gauge, lime inventory panel and lime log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice lime need | no | partial | no | `recommend_lime` is a read-only tool whose output lands in the inbox; no "Lime needed" card |
| Apply lime | yes | yes | no | Apply lime maps to `apply_lime` (`action-catalog.ts:139-146`); schema includes tons per acre, spreader id |
| See pH and target band | no | no | no | pH is not in the field projection (`view-model.ts:72`); no gauge |
| Kit requirement explained | no | no | no | The kit is a `buy_machine` option; refusal arrives as a code |
| Expected pH delta preview | partial | partial | no | Generic preview (`preview-results.tsx:12-58`); no pH delta line |
| Lime inventory and freshness | no | partial | no | Inventory aggregates by product (`holdings-card.tsx:119-138`); freshness has no UI |
| Stale / sufficient-field warnings | no | no | no | Engine codes only |
| 7-day lead visible | no | no | no | Machinery projection has no delivery date (`observation.ts:83`) |
| Condition / repair / lay-up | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`) |
| Lime log with pH response | partial | partial | no | Local journal + generic records (`records.ts:135`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No pH surface.** The field pH, target band and lime recommendation are not shown; `recommend_lime` output is a text inbox entry.
- **Kit state is invisible.** The player learns about `lime_spreader_kit` only when the pass is refused; there is no "Add lime kit" card or one-click fix.
- **No expected delta.** The preview does not say how much pH should move for the tons spent.
- **Lime inventory is anonymous.** Tons on hand and freshness date are not displayed, so staleness cannot be judged.
- **No sufficiency warning.** Spreading on an already-buffered field is not flagged before commitment.
- **Lead time is hidden.** The 7-day delivery is not visible in shop or holdings.
- **Trafficability is hidden.** Wet/frozen refusals arrive after submission.
- **No next-season pH response card.** The payoff of liming is never shown.

## Proposed UX

- **"Lime needed" card** on a field below the pH target: current pH, target band, recommendation in tons and a "Plan lime" button.
- **Lime Planner:** field picker with pH, target band, recommendation, lime freshness and trafficability; rate stepper; preview of expected pH delta, tons, hours, diesel and cost.
- **pH gauge:** labelled bands with the field marker, the target range and a plain verdict ("Acidic - lime will help" / "In band - skip" / "Too fresh - wait").
- **Kit card:** state and a one-click option, with "The spreader needs the lime kit to carry lime."
- **Lime inventory panel:** tons on hand, freshness date, source and a buy action.
- **Spreader asset page:** condition ring, hours, service due, kit state, attached tractor.
- **Shop compare card:** new / used / lease, 7-day lead, 75 hp, 12.2 m, kit price.
- **Primary flow:** field card "pH 5.6 - below target" -> planner -> kit check -> rate -> preview delta -> Spread lime -> pH forecast updates and the lime log records it.

## Data and server needs

- Surface field pH (and the lime recommendation) in the fields projection, or promote `recommend_lime` output into `TurnContext`.
- Add kit state, installed options, delivery date and condition to the machinery projection (`observation.ts:83`).
- Expose lime inventory with tons, freshness and source as lot-level inventory (today it is aggregated, `observation.ts:112-148`).
- Return typed `apply_lime` preview details: tons, hours, diesel, cost, expected pH delta and stale/sufficient warnings.
- Record lime applications with tons, date and pH response in typed records, and add a next-season response note to the field card.

## Accessibility

- The planner is fully operable by keyboard; the primary action follows the preview.
- The pH gauge uses labelled bands and a text verdict, not colour alone.
- Warnings use icon + text.
- Reduced motion removes gauge animation.
- Units are shown (t, ac, h, L, hp, m); pH is explained as a scale with a target band.
- Tables have headers and readable row heights.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The kit requirement is explained and fixable in one click.
- [ ] The expected pH delta is shown before tons are spent.
- [ ] Stale lime and an already-sufficient field produce plain warnings.
- [ ] The 7-day lead is visible before purchase and tracked after.
- [ ] Lime tons, hours, diesel and cash change exactly once.
- [ ] The lime log and pH response are inspectable.
- [ ] Retrying a rejected job does not double-charge or double-apply.

## Core dependencies (out of scope)

- The exact pH buffering, lime dissolution, crop-response and staleness math are engine-owned.
- The hopper capacity is a modeled weight; whether it caps a per-pass tonnage is engine-dependent. If it does not bind, do not draw a fill bar that pretends it does.
- Whether pH sufficiency or lime staleness is a hard booking gate is engine-dependent; warn rather than promise a block the UI cannot enforce.
- Working width, tractor requirement, kit terms and lead time come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
