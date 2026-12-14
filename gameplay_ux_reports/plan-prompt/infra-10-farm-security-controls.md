# Farm security controls - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-10-farm-security-controls.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the new Security desk is a real security surface (installed controls, alarm inbox, theft/incident log, read-only incidents card and quick actions), but the deterrence meter, patrol clock and power state are explicitly unavailable, there is no buyable control catalogue, no patrol countdown, no investigation report and no theft receipt that credits the plan.

## What the prompt asks for

- A Security card in Guided Farm with a deterrence meter, installed controls and `Patrol` / `Investigate` actions; alarms in the Inbox and on the deadline wall.
- A Manual Security entry with install, patrol, raise alarm, investigate and `get_security_status`, including a control picker that shows cost and coverage.
- An AI cockpit Security monitor with the deterrence breakdown, controls, patrol clock, alarms, the model's calls and the theft line each decision affected.
- A priced catalogue (coverage, power need, 365-day persistence), an installed list (site, expiry, condition), a patrol panel with countdown, an alarm inbox with `Investigate` and warned `Dismiss`, an investigation report, a theft receipt and Records > Security.
- One honest deterrence meter whose `Why?` breakdown - cameras, controls x condition, patrol recency, exposure, cap - agrees with the ledger.
- Feedback on install (cost, meter move, receipt), patrol (cost, seven-day renewal), alarm (Inbox item), theft night (one capped loss line with factors) and warnings for stale patrol, expiring control, unresolved alarm and missing power.
- Fairness: the breakdown is inspectable before and after a loss, a rejected action changes nothing, and a duplicate install is refused with the existing control shown.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Security surface reachable from the farm | yes | partial | partial | Office > Security tab (`office-dialog.tsx:183-188`, registered at `office-dialog.tsx:219`, rendered at `office-dialog.tsx:762-768`); five tools in the tool browser (`tool-index-dialog.tsx:53-56`); transcripts only in the cockpit (`AIScreen.tsx:971-1000`) |
| Deterrence meter with `Why?` breakdown | no | no | no | marked unavailable (`security-desk.tsx:255-258`); the factor exists only in tool output (`farm-security.ts:507-543`, `operations.ts:818-824`) |
| Control catalogue with cost, coverage, power, persistence | no | partial | no | the card titled "Control catalogue" lists installed records only (`security-desk.tsx:292-327`); the product catalogue is `SECURITY_CONTROLS` (`farm-security.ts:22-51`) with no frontend consumer |
| Install with preview and confirmation | partial | partial | no | quick action (`security-desk.tsx:277-288`); install tool (`registry/farm-security.ts:22-64`); the generic dialog has a review stage but no meter-after preview (`action-dialog.tsx:134-150`) |
| Installed controls list with site, expiry, condition | partial | partial | no | condition only (`security-desk.tsx:318-322`); `securityControlView` computes site, days remaining and powered (`farm-security.ts:429-464`) but nothing projects it |
| Patrol action and seven-day clock | partial | partial | no | patrol tool (`registry/farm-security.ts:66-79`); clock marked unavailable (`security-desk.tsx:259-262`); freshness window (`farm-security.ts:493-501`) |
| Alarm inbox with investigate and dismiss | partial | partial | no | alarm list (`security-desk.tsx:353-403`); investigate is a quick action; no dismiss tool exists (`registry/farm-security.ts:18-139`) |
| Investigation outcome report | no | partial | no | the engine returns only `{ id, costCents }` (`farm-security.ts:401-426`); no report is rendered |
| Theft receipt with deterrence contributions | no | no | no | multiplier applied (`finance/transfers-night.ts:207-212`) then a bare memo (`finance/transfers-night.ts:221`); the desk admits it cannot show the credit (`security-desk.tsx:433-436`) |
| Power requirement explained | no | partial | no | refusal (`farm-security.ts:207-209`) mapped to a reason and `refuel_generator` (`registry/farm-security.ts:44-58`); the desk marks power unavailable (`security-desk.tsx:263-266`) |
| Duplicate install and cap refusal shown | no | partial | no | engine refuses (`farm-security.ts:211-216`); `language.ts:3-40` has no copy for `DUPLICATE_CONTROL`, `POWER_UNAVAILABLE` or `RECORD_CAP_EXCEEDED` |
| Patrol-stale, expiring-control and unresolved-alarm warnings | partial | partial | no | only uninvestigated alarms and failed perimeter assets alert (`farm-security.ts:560-597`); no patrol or expiry warning is projected |
| Records > Security history | partial | partial | no | the Security tab is the history surface (`office-dialog.tsx:183-188`); patrol history is absent and generic records remain (`records-dialog.tsx:76-111`) |
| AI Security monitor and model calls | no | no | partial | "Recent decisions" and job transcripts (`AIScreen.tsx:971-1000`); no security panel |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The meter, patrol clock and power state are honestly labelled unavailable (`security-desk.tsx:254-267`), but the wire contract has no security slice to fill them: `DeskViews` carries only `incidents` and `floodProtected` from the externalities (`protocol.ts:944-965`, `observation.ts:657-658`), while `securityStatusView` already computes controls, alarms, factor, exposure, powered and patrol days (`farm-security.ts:507-557`).
- There is no control catalogue: the "Control catalogue" card is an installed-records list, and its empty state sends the player to a generic install action (`security-desk.tsx:292-299`) with no cost, coverage, power need or persistence comparison.
- Installed rows show condition only (`security-desk.tsx:302-323`); site, installed day, expiry, coverage contribution and power are computed (`farm-security.ts:429-464`) but never shown, and no removal tool exists (`registry/farm-security.ts:18-139`).
- The patrol promise is not wired through the loss path: `theftDeterrenceFactor` credits a patrol only when a `siteId` is passed (`farm-security.ts:493-501`), and the theft night calls it without one (`finance/transfers-night.ts:210-212`), so a patrol lowers the meter but not the realized loss, despite the tool copy (`registry/farm-security.ts:70-71`).
- The theft line still cannot credit the plan: the severity loss is multiplied and then posted as `Theft loss: <event id>` (`finance/transfers-night.ts:207-221`), and the desk's log repeats inbox text while saying the factor is not visible (`security-desk.tsx:411-438`).
- The alarm inbox has no per-alarm `Investigate` or `Dismiss`; `Dismiss` has no engine action at all, and investigated alarms stay in the same list (`security-desk.tsx:353-399`).
- The investigation produces no outcome story: the engine flips `investigated`, posts $8 and returns an id and cost (`farm-security.ts:379-427`), so there is nothing to render as "who responded, hours, outcome, loss effect".
- Selecting an installed control and pressing Install pre-fills `control_id` with the record id `SEC-<site>-<control>` (`security-desk.tsx:91-100`, `farm-security.ts:220`), which the install tool rejects as `UNKNOWN_PRODUCT` because it expects a product id such as `lighting` (`registry/farm-security.ts:32-34`).
- The quick-action and record filters leak other domains: `/control|camera|lock|lighting/` matches `install_wildlife_control` and `manage_predation` ("priced controls", "lighting") (`security-desk.tsx:14-15`, `predation.ts:31-32`, `wildlife.ts:119-120`), so wildlife and predation controls can appear as security controls and actions.
- The Incidents card is hazard/emergency data, not theft data: it renders `desks.incidents` and `floodProtected` (`security-desk.tsx:102-184`, `protocol.ts:948-961`) with remaining actions as plain spans (`security-desk.tsx:158-169`), so it neither responds to nor explains a security incident.
- Open alarms already cost neighbour standing through trespass complaints (`community.ts:1170-1180`, `community.ts:1375-1402`), but neither the desk nor the alarm row mentions that consequence.
- Refusal and concept copy is missing: `language.ts:3-40` covers `INSUFFICIENT_FUNDS` only, and the glossary has no `deterrence`, `coverage` or `patrol` entry (its only security-adjacent term is `biosecurity`, `glossary.ts:185-186`).

## Proposed UX

- **Security desk header:** replace the three dashed "unavailable" boxes with a meter when `desks.security` exists - a labelled bar `Deterrence 38% (Low)` plus `Expected loss 62% of base`, the numeric factor and a `Why?` expander; keep the honest unavailable card only for a missing slice.
- **Why? breakdown:** a definition list of cameras, each control (coverage x condition), patrol recency, perimeter exposure from failed fences/gates and the cap, each with its contribution and a link to the owning record.
- **Control catalogue:** split the card into `Available to install` (cards for `lighting`, `alarm`, `lock`, `gps_tracker` with cost, coverage, power need, 365-day persistence and the meter after install) and `Installed` (site, installed day, expires day, condition, coverage, `Remove`).
- **Patrol panel:** last patrol day, `Deterrence active for N more days`, the $12 cost, a site picker and `Run patrol`; when stale, put `Run patrol` on the warning itself.
- **Alarm inbox:** one row per alarm with time, site, `Investigate` and `Dismiss`; dismiss warns that the alarm stays unresolved and that neighbours may complain.
- **Investigation report:** a small ticket with responder, hours, $8 cost, outcome and the loss effect on the next theft night.
- **Theft receipt:** severity loss before factors, one line per contribution (lighting, locks, patrol, cameras, fence/gate exposure), the cash cap and the final loss; reopenable from the ledger.
- **Incidents card:** either give each remaining action a button that opens its playbook tool, or move the card to a hazards desk and keep the Security desk about theft, alarms and controls.
- **Primary flow:** theft warning -> open Office > Security -> read the meter and `Why?` -> install lighting (cost and meter after) -> run a patrol -> an alarm fires -> investigate -> the next theft receipt credits lighting, locks and the patrol.
- **AI cockpit:** a read-only Security monitor with the same breakdown, alarms, patrol clock and the model's security calls; no celebration or mascot.

## Data and server needs

- Add a bounded `desks.security` slice built from `securityStatusView` (`farm-security.ts:507-557`): controls with coverage, powered, condition and days remaining, alarms and open count, `theftDeterrenceFactor`, `theftExposureFactor`, failed perimeter ids, `powered`, `patrolDaysRemaining` and cameras.
- Persist the theft breakdown on the ledger line (severity loss, each factor, cap, final loss) instead of the bare memo (`finance/transfers-night.ts:207-221`), or expose it as a receipt record the desk can reopen.
- Thread a site (or the event's location) into the theft path so a patrol can actually multiply the loss, or stop promising that it does (`farm-security.ts:493-501`, `finance/transfers-night.ts:210-212`).
- Project patrol recency and control expiry into the deadline/warning list with `enablingTool` (`observe-views.ts:4412` is the only security alert source today).
- Add engine actions for `Dismiss` and `Remove` before the UI offers them; otherwise label them as unavailable with a reason.
- Add security catalog entries with prefillable keys (`siteId`, `controlId`, `alarmId`) so the desk's quick actions open narrow forms rather than the generic closed schema (`action-catalog.ts:1184-1197`, `action-catalog.ts:1262-1276`).

## Accessibility

- Deterrence is a number and a word, never only a colour: the meter exposes `aria-valuenow`, the word (`Low`/`Medium`/`High`) and the `Why?` list.
- The breakdown, catalogue and installed list are real lists or tables with headers; prices keep units and separators.
- Alarm rows are keyboard-reachable buttons with accessible names (`Investigate alarm ALARM-003`), and focus returns to the row after the action.
- `Dismiss` requires an explicit warned confirmation, reachable by keyboard, and an investigation result is announced politely.
- Sound is opt-in with a visual twin; reduced motion keeps meter and list updates instant.

## Player mental model and learnability

- **Prerequisites:** the student knows theft exists and that a control, a patrol or a camera costs money, and that a patrol costs worker time.
- **Likely misconception:** buying any control removes theft. The factor is a capped product of coverage x condition, cameras, patrol recency and exposure (`farm-security.ts:469-503`), so the `Why?` breakdown must be readable before and after a purchase.
- **First success:** install lighting and see the cost post once and the meter move with the lighting row highlighted.
- **Teaching order:** read the meter and its breakdown, install one control, run a patrol, investigate an alarm, read a theft receipt.
- **Safe practice:** a week with no theft event where controls and a patrol can be tried before the first loss.

## Usability risks

- **Installing a second copy of the same control** - prevention: the catalogue disables an owned product and shows the existing row; recovery: the row opens with condition and expiry. Today the prefill bug sends the record id as a product id (`security-desk.tsx:91-100`).
- **Letting the patrol clock lapse unnoticed** - prevention: the countdown and an Inbox warning; recovery: `Run patrol` on the warning. Today the clock is unavailable (`security-desk.tsx:259-262`) and the patrol does not affect the loss anyway (`farm-security.ts:498-500`).
- **Dismissing an alarm by accident** - prevention: a warned confirmation that names the unresolved consequence; recovery: reopen it read-only. Today no dismiss action exists.
- **Trust risk: a smaller theft line with no explanation** - prevention: every loss lists its contributions and the cash cap; recovery: the receipt reopens from the ledger. Today the memo is bare (`finance/transfers-night.ts:221`).

## Emotional experience and pacing

- **Before:** vulnerability after a theft warning, mixed with curiosity about the catalogue.
- **During:** planning satisfaction as controls and a patrol come together, then a jolt when the alarm fires.
- **After:** agency - the loss was smaller because of choices the player made - or an honest explanation when it was not.
- **Peak and ending:** investigating the alarm is the peak; the theft receipt is the ending, and it must credit the plan without blaming the player.

## Juice and feedback moments

- **Deterrence meter rises on install** (level 1): the bar steps up and the `Why?` row that caused it highlights; reduced motion: instant value; sound: none.
- **Alarm arrives** (level 2): an Inbox item and a card badge with time and site; reduced motion: static badge; sound: optional tone with a visual equivalent.
- **Theft receipt** (level 3, milestone): the loss settles once while each factor is credited in turn; reduced motion: the final breakdown at once; sound: none.
- **Patrol renewed** (level 1): the countdown resets to seven days with the cost line; reduced motion: instant; sound: none.

## Open questions

- Should coverage be shown as a percentage or as expected dollars saved per theft night, and should the meter show deterrence or expected loss share?
- What patrol cadence is worth the worker hours, and should a patrol be site-specific now that the theft path has no site?
- Does investigating an alarm need a chance of a false lead to feel real, or would that feel unfair?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what each control does and what it costs.
- [ ] The deterrence meter has a readable breakdown before and after a purchase.
- [ ] A patrol visibly renews deterrence, expires after its window and affects the theft loss.
- [ ] An alarm has a real investigation outcome, not just a notice.
- [ ] A theft receipt credits the controls that reduced the loss.
- [ ] The same control cannot be installed twice or stack beyond the published cap.
- [ ] A rejected action changes nothing.
- [ ] The Security desk never shows a wildlife, predation or hazard record as a theft control.

## Core dependencies (out of scope)

- Control pricing, coverage, caps and the deterrence formula are engine-owned (`farm-security.ts:22-51`, `farm-security.ts:469-503`).
- The theft-night loss path and its breakdown must be exposed in the journal or observation (`finance/transfers-night.ts:207-221`).
- Patrol recency and alarm outcomes need persisted state and a site-aware theft call (`farm-security.ts:142-156`, `farm-security.ts:493-501`).
- Duplicate-install and cap refusal are engine rules; the engine already refuses duplicates (`farm-security.ts:211-216`), but dismiss and remove do not exist yet.
- Camera servicing and power come from the automation and power seams (`automation-assets.ts:333-340`, `power-system.ts:236-245`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - power & backup card
- **Still open** (this report's own Gaps):
  - The meter, patrol clock and power state are honestly labelled unavailable (`security-desk.tsx:254-267`), but the wire contract has no security slice to fill them: `DeskViews` carries only `incidents` and `floodProtected` from the externalities (`protocol.ts:944-965`, `observation.ts:657-658`), while `securityStatusView` already computes controls, alarms, factor, exposure, powered and patrol days (`farm-security.ts:507-557`). - still open
  - There is no control catalogue: the "Control catalogue" card is an installed-records list, and its empty state sends the player to a generic install action (`security-desk.tsx:292-299`) with no cost, coverage, power need or persistence comparison. - still open
  - Installed rows show condition only (`security-desk.tsx:302-323`); site, installed day, expiry, coverage contribution and power are computed (`farm-security.ts:429-464`) but never shown, and no removal tool exists (`registry/farm-security.ts:18-139`). - still open
  - The patrol promise is not wired through the loss path: `theftDeterrenceFactor` credits a patrol only when a `siteId` is passed (`farm-security.ts:493-501`), and the theft night calls it without one (`finance/transfers-night.ts:210-212`), so a patrol lowers the meter but not the realized loss, despite the tool copy (`registry/farm-security.ts:70-71`). - still open
  - The theft line still cannot credit the plan: the severity loss is multiplied and then posted as `Theft loss: <event id>` (`finance/transfers-night.ts:207-221`), and the desk's log repeats inbox text while saying the factor is not visible (`security-desk.tsx:411-438`). - still open
  - The alarm inbox has no per-alarm `Investigate` or `Dismiss`; `Dismiss` has no engine action at all, and investigated alarms stay in the same list (`security-desk.tsx:353-399`). - still open
  - The investigation produces no outcome story: the engine flips `investigated`, posts $8 and returns an id and cost (`farm-security.ts:379-427`), so there is nothing to render as "who responded, hours, outcome, loss effect". - still open
  - Selecting an installed control and pressing Install pre-fills `control_id` with the record id `SEC-<site>-<control>` (`security-desk.tsx:91-100`, `farm-security.ts:220`), which the install tool rejects as `UNKNOWN_PRODUCT` because it expects a product id such as `lighting` (`registry/farm-security.ts:32-34`). - still open
  - The quick-action and record filters leak other domains: `/control|camera|lock|lighting/` matches `install_wildlife_control` and `manage_predation` ("priced controls", "lighting") (`security-desk.tsx:14-15`, `predation.ts:31-32`, `wildlife.ts:119-120`), so wildlife and predation controls can appear as security controls and actions. - still open
  - The Incidents card is hazard/emergency data, not theft data: it renders `desks.incidents` and `floodProtected` (`security-desk.tsx:102-184`, `protocol.ts:948-961`) with remaining actions as plain spans (`security-desk.tsx:158-169`), so it neither responds to nor explains a security incident. - still open
  - Open alarms already cost neighbour standing through trespass complaints (`community.ts:1170-1180`, `community.ts:1375-1402`), but neither the desk nor the alarm row mentions that consequence. - still open
  - Refusal and concept copy is missing: `language.ts:3-40` covers `INSUFFICIENT_FUNDS` only, and the glossary has no `deterrence`, `coverage` or `patrol` entry (its only security-adjacent term is `biosecurity`, `glossary.ts:185-186`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
