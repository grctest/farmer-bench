# Self-propelled sprayer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-04-self-propelled-sprayer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - spraying is a generic `spray_field` action and the sprayer is a generic machine purchase, but certification, calibration, wind/drift, PHI/REI and bee-hazard gates are not shown anywhere a student would see them before committing.

## What the prompt asks for

- Acquire and run a sprayer as the backbone of crop protection, minding the 35-day lead.
- Make applicator certification and calibration first-class gates, not footnotes.
- Show wind, drift and bee hazard before a pass.
- Show the cost of an overdue calibration: over-application, overlap waste and a drift notice.
- Keep wear, fuel, repair and resale legible.
- Offer wait, calibrate or contractor when a spray is blocked.
- Roll back a rejected spray without consuming chemical or cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Order the sprayer (35-day lead) | partial | partial | no | `buy_machine` form; no lead display or on-order card |
| Certification gate | partial | partial | no | Worker certifications appear in `workforce-panel.tsx`; the spray dialog does not check or link them |
| Calibration state and 180-day clock | no | partial | no | `calibrate_equipment` specialist form; no days-remaining or overdue chip |
| Wind / drift preview | no | no | no | `WeatherView.days` has `windMs`; no drift check component |
| PHI / REI and bee hazard | no | no | no | No labels or warnings in `action-dialog.tsx` |
| Overdue-calibration waste and drift notice | no | partial | no | Server result text in the inbox |
| Contractor fallback | partial | partial | no | Contractor tools exist as specialist forms |
| Repair / sale preview | partial | partial | no | Generic machinery tools |

## Gaps

- `spray_field` is a plain form; the sprayer's condition, tank, calibration age and certified operator are not in the dialog.
- Calibration is a separate hidden tool. There is no chip on the machine or field explaining the consequence of being overdue.
- Wind is available in the weather projection but is not connected to spraying; no safe/caution/unsafe bands or buffer distance.
- PHI/REI dates and bee-hazard chips have no representation, and the crew panel's certification list is not linked to the spray action.
- The drift notice is not persisted on the field; the player cannot see which pass caused it.
- No 35-day order countdown exists.

## Proposed UX

- **Spray planner dialog** (opened from a field card or the Spray action): field, target pest, product, a wind gauge with safe/caution/unsafe bands, buffer distance, PHI and REI dates, a bee-hazard chip, expected efficacy, chemical and fuel cost, and operator certification.
- **Calibration panel**: each calibration kind with its interval, days remaining and an "Overdue" chip that states the consequence ("chemical is drifting and you are paying for it").
- **Certification card** in the crew panel with a training action; the spray confirm is disabled with a "No certified applicator" reason and a training link.
- **Drift notice** pinned to the field record after an uncalibrated pass.
- **Sprayer machine card** with condition, hours, fuel, service, calibration and bound orders; **on-order card** for the 35-day lead.
- Primary flow: pest alert -> Spray -> planner (wind/label/bee preview) -> if blocked: Wait / Calibrate / Hire contractor -> confirm -> result with efficacy and waste -> drift notice if applicable.

## Data and server needs

- Extend `TurnContext.machines` with sprayer-specific fields (tank L, calibration kinds and days remaining, condition) and type it in `src/_elysia/app/src/protocol.ts`.
- Project worker certifications per worker (already present in `WorkforcePanel`) and cross-link them to the spray tool's requirement.
- Use `WeatherView.days` for wind/temperature; add PHI/REI and bee-hazard data to preview results (`POST /api/sessions/:sessionId/preview`).
- Persist the drift notice in the field observation (server projection over existing state) so it can render on the field card.
- Keep seed redaction.

## Accessibility

- Wind is a number plus a labelled band, not color alone; warnings are announced and icon-labelled.
- Keyboard path through planner, drift check and confirm; dialogs use `useFocusTrap`.
- Tabular numbers, AA contrast, reduced motion for wind animation.

## Acceptance criteria

- [ ] A student can spray a field legally without reading JSON.
- [ ] Certification and calibration are visible gates with plain explanations.
- [ ] Wind, drift, PHI/REI and bee hazard are previewed before confirmation.
- [ ] An overdue calibration produces a visible waste and a drift notice.
- [ ] A blocked spray offers wait, calibrate or contractor options.
- [ ] Repair and sale show net cash and NAV.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Certification requirements, calibration intervals and over-application postings are engine rules.
- Drift tolerance and bee-hazard conditions are server-side checks.
- Delivery lead and used condition are catalog values.
- Whether switch-trip speed is the only place the catalog speed applies is a core detail.
