# Spray hand - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-09-spray-hand.md` against the current FarmBench dashboard.

## Verdict

Partially supported - Spray a field is a Guided action with a weather card in Manual, but there is no spray day planner, label card, conditions gate, neighbour/pollinator warning, certification badges or PPE checklist.

## What the prompt asks for

- Make certification a visible, earned milestone: both credentials before any spray order.
- Turn the label into an understandable card: rate, pre-harvest interval, re-entry interval, plant-back and buffers.
- Make conditions part of the decision: wind, humidity, rain, flowering crops, hives and downwind neighbours.
- Make drift and residue consequences real and repairable.
- Teach good practice: calibration, rinsate, changeover, PPE and filings.
- Provide a Spray day planner (field and target | product and label card | conditions and gate summary).
- Show certification badges as earned or locked with exam details, attempts left and cooldown.
- Show sprayer readiness (calibration, last cleanout, compatibility, out-of-tolerance warning).
- Require a PPE checklist before confirmation.
- Preview the label gate, wind and buffer check, re-entry time, cost and expected benefit.
- Warn when wind is toward a neighbour, a crop is flowering with hives in range, the sprayer is out of calibration, or a certificate is missing.
- After spraying: journal line, crop pressure delta, re-entry chip, and any drift complaint with standing loss and a repair path.
- Exam attempts always show fee, chance, attempts left and cooldown, win or lose.
- Support assign specialty, certify (applicator or handler), spray duty, plan spray, calibrate, rinse/change product, notify neighbour and treat a complaint.
- In AI mode, show the pre-spray decision (proceed, hold, notify), gate values and post-spray outcome.
- Keyboard planner, wind direction as arrow plus words, icon-plus-text gates, unit switching, timer announcements, reduced motion and trapped focus.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Assign spray specialty | no | partial | no | `manage_workforce` shortcut/tool; `workforce-panel.tsx` shows no specialty chip |
| Certification badges and exam flow | no | partial | no | `apply_certification`, `get_certifications`, `log_certification_record` are Manual tools; no badge UI |
| Spray a field | partial | partial | no | `action-catalog.ts` `spray` (`spray_field`) targets a field with machine and operator text inputs |
| Label card (rate, PHI, REI, plant-back, buffer) | no | no | no | No component renders product label data |
| Conditions card (wind, humidity, rain, window) | partial | partial | no | `weather-card.tsx` shows forecast in Manual; no wind direction, window countdown or gate |
| Neighbour and pollinator warnings | no | no | no | Neighbour data exists only in the raw observation; no warning strip |
| Sprayer readiness and calibration | no | partial | no | `manage_sprayer` is a Manual tool; no readiness card |
| PPE checklist | no | no | no | No checklist |
| Preview of gate, cost and benefit | partial | partial | no | `action-dialog.tsx` / `PreviewResults` show code, sections and primitive details |
| Drift complaint and repair path | no | no | no | Complaint records are not surfaced; no repair action |
| AI spray decision view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/game/action-catalog.ts` `spray` exposes only field, machine and operator; it cannot express product, rate, buffer, certification or PPE, and there is no spray planner.
- `src/_astro/src/components/forms/schema-form.tsx` renders the raw spray schema with no label interpretation, gate rows or units.
- `src/_astro/src/components/game/workforce-panel.tsx` has no certification badges, expiry or cooldown; certifications are a comma-joined string.
- `src/_astro/src/components/game/journal-panel.tsx` never shows neighbour complaints or a repair path; alerts are plain strings.
- `src/_elysia/app/src/sessions/observation.ts` exposes neighbours with standing but the frontend has no directory or warning surface; weather is a full observation record but `weather-card.tsx` only shows a forecast.
- `src/_elysia/app/src/sessions/manager.ts` preview returns no label gate or condition results for sprays.

## Proposed UX

- **Spray day planner (Guided, opened from Spray a field):** three columns that stack on narrow screens - Field & target (field card with pest/weed/disease pressure) | Product & label | Conditions & gates.
- **Label card:** product name, allowed rate, PHI "Do not harvest for 14 days", REI "Stay out 8 hours", plant-back "Wait 30 days", buffer "30 m", pollinator warning - each icon plus plain words.
- **Conditions card:** wind speed and direction arrow with words ("from the west, toward Orchard Ridge"), humidity, rain chance, leaf wetness and "Window closes in 4 h".
- **Neighbour/pollinator card:** nearest sensitive neighbours with distance and bearing, downwind warning, hive markers and a Notify button that records the notification.
- **Certification badges:** "Applicator certificate - earned" and "WPS handler certificate - locked", with exam fee, chance, attempts left and cooldown. A failed exam dialog says "Not this time. The fee is spent; retry in 7 days."
- **Sprayer readiness:** calibration "In tolerance (last calibrated 12 days ago)", last cleanout, product compatibility and an out-of-tolerance warning.
- **PPE checklist:** required gear with checkboxes that must all be confirmed before Confirm enables.
- **Gate summary:** rows Certification, Wind, Buffer, Re-entry, Calibration, Stock - Pass / Warning / Blocked with a Fix link each. Blocked rows disable Confirm with the reason.
- **After spray:** a re-entry chip on the field ("Re-entry in 8 h"), a crop-pressure delta in the journal, and a drift complaint card with standing loss plus Respond, Donate and Adjust next spray.
- **Primary flow:** field shows pressure -> Spray -> pick product and hand -> read gates -> notify neighbour if amber -> confirm PPE -> Preview -> Spray -> journal and field chip -> repair a complaint if one lands.

## Data and server needs

- Project product label data (rate, PHI, REI, plant-back, buffer, pollinator flag) into the tool context or a `products` extension; `protocol.ts` products currently carry only id, name and category.
- Extend `workers` with certifications as objects (id, earned, expiry, cooldown, attempts) instead of strings.
- Add a `sprayer` machine projection (calibration, last cleanout, compatibility) and a spray-window weather projection (wind direction, leaf wetness, window end).
- Add neighbour sensitivity and hives to a typed `neighbours` projection (the observation already has sensitiveCrop, distance and bearing).
- Extend `PreviewResult` with label gate rows, buffer result, cost and expected benefit.
- Surface drift complaints as actionable alerts with a target neighbour and a repair tool; the alerts array is currently untyped.
- Add `GET /api/sessions/:sessionId/spray-planner` or embed the pieces in `SessionDetail`; reuse `/preview`.

## Accessibility

- Planner is keyboard-operable; field, product and hand are searchable lists; focus is trapped and returned.
- Wind direction is an arrow plus words; gate rows are icon plus text.
- Buffer distances follow the player's units with the metric value available.
- Re-entry and window timers are text, announced at thresholds via a polite live region.
- Reduced motion disables the wind arrow animation; the direction label remains.
- The Confirm button is reachable before any destructive step.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can certify a hand and send a compliant spray without reading JSON.
- [ ] Both certificates are required and the missing one is named before the order can bind.
- [ ] The label card states rate, pre-harvest, re-entry, plant-back and buffer in plain language.
- [ ] Wind, neighbours, hives and calibration are visible before the player confirms.
- [ ] A drift event produces a visible complaint and a repair path, not a log line.
- [ ] A refused spray consumes no chemical and mints no crop quality.
- [ ] Exam cost, attempts, cooldown and result are all shown.

## Core dependencies (out of scope)

- Exam odds, drift risk math, weather windows, label enforcement points, calibration effects and standing deltas live in the engine. The UX presents gates and outcomes.
- The certification catalog and which operations require each certificate are engine data. The UX reads and explains them.
- Off-duty life is not simulated.
