# Security camera - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-09-security-camera.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already models a 400,000¢, 0.5 kW, wearing camera that feeds a clamped theft-deterrence factor, but the dashboard has no security surface: the camera is a generic asset record with no card, the night report is an aggregate cash line, and the theft comparison does not exist.

## What the prompt asks for

- A security camera bought, placed, powered, bound to a night rule and maintained as a capital asset with visible upkeep.
- Value made legible: theft losses before/after, deterrence split across camera, other controls and patrol freshness, never a guarantee.
- The trade-off taught: 400,000¢ capital, 30,000¢/yr service, 0.5 kW load versus 0.1 h/day saved and reduced theft.
- Condition and power honest: wear, service due and outages visible before protection silently stops.
- A complete one-sitting loop: notice risk, buy, bind, verify a night, service, repeat.
- Guided Farm: "Protect the farm" card, four-step checklist (camera, power, rule, patrol), night report row, low-condition follow-up.
- Manual: shop listing, Holdings row, More Tools entries, Night report panel, map badge.
- AI cockpit: purchase/rule/service calls in the transcript, condition sparkline, power-load row, theft-loss chart with decisions marked.
- Failure paths that are specific and non-destructive: no cash, asset cap, no rule, no power, worn out, duplicate purchase.
- Accessibility: full keyboard path, condition as text plus labelled bar, units, screen-reader deterrence sentence, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Camera as a capital asset | partial | partial | partial | `buy_automation` buys by `assetKind` (`operations.ts:673-700`); it is a specialist form, not a curated action (`action-catalog.ts:1248-1266`) |
| Camera holdings card | no | no | no | `automationPlan` renders only generic status/rule/power/upkeep lines (`automation-plan.ts:193-237`); no camera view model exists |
| Condition, power, rule and next action in one place | no | no | no | fields are mined by regex in `equipment-desk.tsx:1350-1435`; condition is not tied to a next action |
| Bind `security` rule | partial | partial | partial | `set_automation` (`operations.ts:387-522`); read-only rule drawer (`equipment-desk.tsx:1406-1435`) |
| Power load visible | partial | partial | no | `PowerPanel` (`power-panel.tsx:112-285`) via `powerSummary` (`power-plan.ts:238-268`) |
| Service with fee and resale | partial | partial | partial | `service_automation` (`operations.ts:746-774`); `serviceQueue` shows fee/resale only if fields are reported (`automation-plan.ts:281-306`) |
| Sell preview and rule unbind | partial | partial | partial | `sell_automation` returns proceeds (`operations.ts:717-740`); no rule-unbind copy |
| Night report per asset | no | no | no | `DayRecapDialog` lists only aggregate cash/messages/alerts (`feedback.ts:80-120`, `day-recap-dialog.tsx:15-45`) |
| Theft-loss history and comparison | no | no | no | engine computes theft in `transfers-night.ts:182-260`; nothing in `_astro/src` mentions theft |
| Deterrence breakdown | no | no | no | one aggregate number from `theftDeterrenceFactor` (`farm-security.ts:469-500`); no per-source view |
| Honest "notice-only" camera copy | no | no | no | classified in `automation-assets.ts:730-746` and `automation-effects.ts:822-830`; never shown |
| Service-due warning | partial | partial | partial | threshold `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` (`automation-assets.ts:643`); alerts surface in the journal (`journal-panel.tsx:52-56`) |
| Grid outage and recovery | partial | partial | partial | `report_grid_outage` (`operations.ts:834-872`); power alerts render as free text (`power-panel.tsx:258-280`) |
| Map badge | no | no | no | no security, camera or theft reference in `_astro/src` components |
| AI decision visibility | no | no | partial | tool names only (`RunDetail.tsx:553`, `decision-trace-panel.tsx:114-150`) |
| Condition sparkline / theft chart | no | no | no | no chart primitive in the dashboard; only bar/gauge components |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The camera never gets an identity. `records.ts:80-85` singularizes state keys, so automation assets arrive as kind `asset`; `automationChoices` keeps only kinds matching `AUTOMATION_KIND` (`automation-plan.ts:39-40,168-191`), so a `security_camera` row is not guaranteed to appear at all, let alone as a camera.
- No theft surface exists. `theftNight` posts a loss and `farm-security.ts:469-500` computes the factor, but `_astro/src` has no theft, camera or patrol reference; the player sees only a cash drop in the day recap (`feedback.ts:80-120`).
- Deterrence is one opaque number. Even if shown, `theftDeterrenceFactor` multiplies camera (0.25), each control, patrol (0.9), exposure and a clamp, and returns a single value (`farm-security.ts:469-500`); no labelled contributions can be rendered without a new projection.
- The camera's honest limits are engine-only. `AUTOMATION_ASSET_EFFECTS.security_camera = 'notice_only'` (`automation-assets.ts:745`) and the Night notice says it changes no state (`automation-effects.ts:822-830`), but the purchase form says nothing.
- No service-due path in place. The 10% threshold exists (`automation-assets.ts:643`), yet the automation card has no service button, no fee preview and no "needs service" chip; the generic journal alert is easy to miss.
- Purchase is a raw specialist form: no capital/service/kW preview, no cap count, no generator-reserve impact, no duplicate pointer (`operations.ts:673-700`).
- `report_grid_outage` and `patrol` verbs have no home. They are specialist tools (`operations.ts:834-872`, `farm-security.ts:66-104`), while the power panel does not link to them.
- The AI cockpit shows humanized tool names but no camera condition series, power-load row or theft chart (`decision-trace-panel.tsx:114-150`).

## Proposed UX

- **Camera detail card (Office > Equipment, or a new Security shelf):** title `Yard camera C-1`, condition bar `82% - good` (text first), service-due chip, power badge `Grid - 0.5 kW`, rule chip `Night security`, last-night line `Ran - deterrence applied`, and one primary button chosen from state: `Bind rule` > `Restore power` > `Service (3,000¢)`.
- **Security overview card:** a 30-day theft-loss strip (each loss as a dated row with the amount), a labelled breakdown `Camera 25% - Lighting 12% - Patrol fresh 10% - Exposure x1.2 - Clamped at 35%`, and the plain sentence "These controls share one deterrence factor; none of them guarantees no theft."
- **Purchase dialog:** capital, yearly service, kW load, `0.1 h/day labour saved`, current asset count vs cap, generator reserve before/after, and a one-line honesty note: "The camera deters theft at night while powered and serviced; it is not a shield."
- **Night report (expand the day recap):** one row per automation asset with a status word (`Ran`, `Skipped: no power`, `Skipped: worn out`, `Skipped: no rule`) and, for the camera, `deterrence applied: 25% share`.
- **Four-step guided checklist:** `Buy camera` -> `Provide power` -> `Bind night rule` -> `Pair a patrol`, each step a button with a done state and the cost beside it.
- **Service flow:** a due chip at 10% opens `Service camera` with fee, resulting condition 100% and the next due estimate; the camera is never removed.
- **Sale flow:** preview resale at current condition and the rule that will be unbound, with a single `Sell and unbind` confirmation.
- **Power cross-link:** the camera row in `PowerPanel` jumps to the camera card, and an outage banner lists `Camera offline - 1 asset paused`.
- **Empty state:** "No security cameras yet. A camera deters theft at night, but it needs power and a bound rule."
- **Primary flow:** theft line in the journal -> security card -> buy with costs -> checklist -> bind rule -> night report `Ran` -> service at 10% -> 30-day loss comparison.

## Data and server needs

- Add a `security` block to `DeskViews` (`protocol.ts:931-962`) carrying `theftDeterrenceFactor`, `theftExposureFactor`, `patrolDaysRemaining`, `powered`, open alarms and per-camera `{ id, conditionPct, powered, ruleBound, lastNightStatus }`, assembled from `securityStatusView` (`farm-security.ts:507-565`) and `installedSecurityCameras` (`automation-assets.ts:332-340`).
- Add a `theftHistory` array (day, severity, raw loss, realized loss, factor applied) sourced from the theft ledger lines posted in `transfers-night.ts:182-260`, bounded like other desk arrays (`observation.ts:610-652`).
- Expose a deterrence breakdown (camera share, control shares, patrol share, exposure, clamp) from the same reads as `theftDeterrenceFactor`; today it returns only the product (`farm-security.ts:469-500`).
- Project automation assets as first-class records with their asset kind, condition, rule and load instead of leaving them as generic `asset` rows (`records.ts:80-85,196-260`).
- Return preview details from `buy_automation` (capital, annual maintenance, kW, hours saved, cap, duplicate id) rather than `costCents` alone (`operations.ts:673-700`).
- Include the camera's `notice_only` class and the last Night note in the inbox entry (`automation-assets.ts:730-746`, `automation-effects.ts:822-830`).
- Surface `report_grid_outage` and `run_security_patrol` as contextual actions with their costs (`operations.ts:834-872`, `farm-security.ts:66-82`).

## Accessibility

- Keyboard path: security card -> camera row -> detail card -> purchase/service dialog -> confirm; focus enters on the dialog title and returns to the camera row on close.
- Condition is text plus a labelled `role="progressbar"` with `aria-valuenow`/`aria-valuetext` ("82%, good"), never colour alone; power and rule are words with icons.
- Numbers use tabular figures and explicit units: `¢`, `kW`, `%`, `h/day`, `nights`.
- The theft strip has a caption and a text summary ("3 thefts in 30 days, 41,250¢ realized after deterrence"); the breakdown has a screen-reader sentence.
- Reduced motion removes the map pulse and count-ups; the night table and breakdown are unchanged.

## Player mental model and learnability

- **Prerequisites:** the student knows valuable inventory can be stolen and that one measure rarely solves a risk.
- **Likely misconception:** one camera guarantees no theft. The overview must show the shared, clamped factor and the actual 30-day losses beside it.
- **First success:** finish the four-step checklist and read a night report that says `Ran` with the deterrence share.
- **Teaching order:** the theft line, the costs, the rule, power, the night report, then service and patrol pairing.
- **Safe practice:** the card appears only after a theft or valuable inventory, and the checklist walks the loop once with reversible steps.

## Usability risks

- **Buying a camera with no power or rule** - prevention: the card always shows power, rule and the single next action; recovery: each missing step has an explicit button.
- **Reading deterrence as a guarantee** - prevention: copy says it is shared and clamped; recovery: the 30-day loss strip shows the real outcome.
- **Ignoring condition decay** - prevention: a service-due chip at 10% with the fee; recovery: one-click service keeps the asset in place.
- **Selling leaves a dangling duty** - prevention: the sale preview names the rule that will be unbound; recovery: `Sell and unbind` does both atomically.

## Emotional experience and pacing

- **Before:** a sting - something was taken, or something valuable sits unguarded.
- **During:** purposeful setup - a short checklist with clear prices and one honest limit.
- **After:** guarded calm backed by a night report, not a vague "you feel safer".
- **Peak and ending:** the first `Ran` night report is the peak; the 30-day before/after comparison is the ending. Remove false safety.

## Juice and feedback moments

- **Night report row** (level 1): the camera row settles with `Ran` and the deterrence share; reduced motion: same table; sound: none.
- **Checklist completion** (level 2): four steps check off and the map badge appears; reduced motion: instant checks; sound: none.
- **Theft comparison** (level 2): the loss strip settles and a plain sentence summarizes it; reduced motion: data table only; sound: none.

## Open questions

- Can a student read what patrol freshness contributes without a patrol explanation?
- Is a single camera ever worth 400,000¢ against typical theft losses, or should the first one be a story grant?
- Should the deterrence clamp be shown as numbers or kept as a range?

## Acceptance criteria

- [ ] A student can buy, bind and power a camera without reading JSON or a tool name.
- [ ] The camera card always shows condition, power, bound rule and the single best next action.
- [ ] The purchase preview includes capital, yearly service, kW load and the asset cap before confirmation.
- [ ] Deterrence is described as shared across camera, controls and patrol freshness; no copy implies a guarantee.
- [ ] A service-due warning appears at 10% with a one-click service action and fee.
- [ ] The night report explains every skipped execution and never silently drops protection.
- [ ] Selling previews resale and unbinds the rule without a dangling duty.
- [ ] The 30-day theft-loss comparison is visible in the journal and can be reopened.

## Core dependencies (out of scope)

- Theft-event generation, the final deterrence clamp and condition decay live in the core (`farm-security.ts:469-500`, `transfers-night.ts:182-260`, `automation-assets.ts:245-261`); the UI can only present the disclosed factor and history honestly.
- The camera's Night effect is notice-only (`automation-assets.ts:730-746`); making the camera itself reduce theft would be an engine change.
- Power availability and generator reserve are engine-owned (`automation-assets.ts:316-330`); the UI reads and explains them rather than recomputing them.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - power & backup card
  - automation asset cards
- **Still open** (this report's own Gaps):
  - The camera never gets an identity. `records.ts:80-85` singularizes state keys, so automation assets arrive as kind `asset`; `automationChoices` keeps only kinds matching `AUTOMATION_KIND` (`automation-plan.ts:39-40,168-191`), so a `security_camera` row is not guaranteed to appear at all, let alone as a camera. - _likely addressed - verify_ (wave: "automation asset cards")
  - No theft surface exists. `theftNight` posts a loss and `farm-security.ts:469-500` computes the factor, but `_astro/src` has no theft, camera or patrol reference; the player sees only a cash drop in the day recap (`feedback.ts:80-120`). - still open
  - Deterrence is one opaque number. Even if shown, `theftDeterrenceFactor` multiplies camera (0.25), each control, patrol (0.9), exposure and a clamp, and returns a single value (`farm-security.ts:469-500`); no labelled contributions can be rendered without a new projection. - still open
  - The camera's honest limits are engine-only. `AUTOMATION_ASSET_EFFECTS.security_camera = 'notice_only'` (`automation-assets.ts:745`) and the Night notice says it changes no state (`automation-effects.ts:822-830`), but the purchase form says nothing. - still open
  - No service-due path in place. The 10% threshold exists (`automation-assets.ts:643`), yet the automation card has no service button, no fee preview and no "needs service" chip; the generic journal alert is easy to miss. - still open
  - Purchase is a raw specialist form: no capital/service/kW preview, no cap count, no generator-reserve impact, no duplicate pointer (`operations.ts:673-700`). - still open
  - `report_grid_outage` and `patrol` verbs have no home. They are specialist tools (`operations.ts:834-872`, `farm-security.ts:66-104`), while the power panel does not link to them. - _likely addressed - verify_ (wave: "power & backup card")
  - The AI cockpit shows humanized tool names but no camera condition series, power-load row or theft chart (`decision-trace-panel.tsx:114-150`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
