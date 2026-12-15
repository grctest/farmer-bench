# Farm security controls - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-10-farm-security-controls.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has a complete, priced security system (four controls, site patrols with a seven-day clock, alarms, investigations, cameras and a multiplicative deterrence factor that really reduces theft loss), and the Security desk lists installed controls, alarms, gate access and the theft log; but the deterrence meter, patrol clock and power state are explicit `unavailable` placeholders, the purchasable catalogue is not shown, and no theft receipt credits the player's choices.

## What the prompt asks for

- Security as a catalogue of understandable, priced choices with trade-offs: coverage, power needs, cost and persistence.
- One honest deterrence meter that connects controls, patrols and cameras to realized theft loss.
- Patrol and alarm response as active decisions with time and money costs, not passive buffs.
- A theft receipt that explains the loss and credits the choices that reduced it.
- No illusion: a control that does not change the loss path is called out, not sold as protection.
- Guided Farm: a `Security` card with a deterrence meter, installed controls and `Patrol`/`Investigate`; theft warnings and alarm events in the Inbox and on the `Deadline wall`.
- Manual: `More tools` -> `Security`; install control, run patrol, raise alarm, investigate alarm, `get_security_status`; a schema form with a control picker carrying cost and coverage.
- AI cockpit: a `Security monitor` with the deterrence breakdown, installed controls, patrol clock, alarms, the model's calls and the theft line each decision affected.
- Screens: labelled deterrence bar with a `Why?` breakdown, control catalogue cards, installed list with expiry and condition, patrol panel, alarm inbox with `Investigate`/`Dismiss`, investigation report, theft receipt and Records > Security.
- Feedback: cost, coverage, power and persistence before install; one cash decrease and a meter move; patrol cost and seven-day renewal; alarm outcome; one capped theft line; warnings for stale patrol, expiring control, unresolved alarm and missing power.
- Actions: install (one confirm naming control and price), patrol, raise alarm, investigate, view status, remove or expire, set a patrol reminder.
- Progression: unlock with the first theft warning, with tutorial steps for install, patrol and investigation, and mastery badges.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Security card with deterrence meter | partial | partial | partial | the Gate access card prints deterrence and exposure (`security-desk.tsx:597-604`, `733-741`) from `observe-views.ts:2909-2915`; the Security desk itself renders an `Unavailable` deterrence placeholder (`security-desk.tsx:825-828`) |
| Deterrence breakdown (`Why?`: cameras, controls, patrol, exposure, cap) | partial | partial | no | `theftDeterrenceFactor` multiplies cameras, controls, fresh patrol and exposure (`farm-security.ts:480-524`) and `get_security_status` returns controls, factor and patrol days (`farm-security.ts:526-577`); no UI lists the factors separately |
| Purchasable control catalogue with cost, coverage, power, persistence | no | partial | no | `SECURITY_CONTROLS` carries all four profiles (`farm-security.ts:22-53`), but the desk's `Control catalogue` only lists already-installed records (`security-desk.tsx:863-923`) and the install tool's schema is the generic fallback key list |
| Control picker offers the four control ids | partial | partial | no | `controlId` is a free/fallback field; the only `controlId` option source maps to wildlife controls (`entity-options.ts:246-254`), which is a different enum |
| Install one confirm naming the control and price | partial | partial | no | `install_security_control` exists (`registry/farm-security.ts:22-63`) with engine-side power, duplicate, cap and cash checks (`farm-security.ts:207-247`); the dialog shows the generic choice summary, not profile cost/coverage |
| Duplicate install refused and existing shown | partial | partial | no | the engine returns `DUPLICATE_CONTROL` (`farm-security.ts:224-227`) and the copy is explained (`language.ts:52`); the existing control is not opened from the error |
| Patrol panel with clock and `Run patrol` | partial | partial | no | `run_security_patrol` exists (`registry/farm-security.ts:66-82`) and the engine computes `patrolDaysRemaining` (`farm-security.ts:526-577`); the desk shows a `Patrol clock` placeholder (`security-desk.tsx:829-832`) and the projection does not carry the clock |
| Alarm inbox with `Investigate` / `Dismiss` | partial | partial | partial | alarm records list with an `investigated` badge (`security-desk.tsx:924-995`); no per-alarm verb, `Dismiss` does not exist, and investigation is a generic quick action (`registry/farm-security.ts:104-120`) |
| Investigation report with outcome | partial | partial | no | `investigateSecurityAlarm` returns the outcome (`farm-security.ts:390-479`); only the generic receipt shows it |
| Theft receipt crediting the controls | no | no | no | the theft night posts a capped ledger debit and memo (`transfers-night.ts:181-250`); no receipt lists the factors |
| Power state for controls | no | no | no | the desk shows a `Power state` placeholder (`security-desk.tsx:833-837`) although the power seam is published (`observe-views.ts:2916-2935`) |
| Records > Security history | partial | partial | no | the records search lists control and alarm records (`security-desk.tsx:766-772`, `841-923`); patrols and thefts are not retained in a history view |
| Empty/teaching state | partial | partial | no | `No security controls installed. Lighting, alarms, locks and GPS...` (`security-desk.tsx:863-870`) teaches the catalogue idea but not the trade-offs |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The deterrence meter placeholder is false: `theftDeterrenceFactor` is a projected dashboard value (`observe-views.ts:2911`) already rendered on the Gate access card (`security-desk.tsx:741`), yet the Security desk says it is "a tool readout, not a dashboard value" (`security-desk.tsx:826`).
- The patrol clock is computed engine-side (`farm-security.ts:526-577`) but never projected; the desk can only show a placeholder (`security-desk.tsx:830`).
- The power state is a placeholder (`security-desk.tsx:836`) although `powerAvailable` is engine state and the infrastructure desk already publishes the power seam (`observe-views.ts:2916-2935`; `power-system.ts:236-246`).
- The purchasable catalogue never reaches the UI: cost, coverage, power need and 365-day persistence are engine constants (`farm-security.ts:22-53`), so a player cannot compare controls before buying.
- `controlId` has no trustworthy picker; the shared entity options map it to wildlife controls (`entity-options.ts:246-254`), while the security enum is `lighting`, `alarm`, `lock`, `gps_tracker` (`farm-security.ts:22-53`).
- The security tools fall back to the generic key list schema (`input-schema-fallbacks.json`), so the install form offers dozens of irrelevant optional fields instead of `site` and `control`.
- An alarm cannot be investigated from its own row, and `Dismiss` - which the prompt treats as a warned decision - does not exist.
- No theft receipt keeps the loss, cash cap and each factor's contribution; the ledger memo is the only trace (`transfers-night.ts:221-250`).
- Patrols and thefts are not retained under Records > Security; only controls and alarms are searchable records (`security-desk.tsx:766-772`).

## Proposed UX

- **Security card header:** a deterrence bar labelled `Deterrence 0.62x - Low` with `Why?` opening a factor list (`Cameras - none · Controls -0.18 · Patrol -0.10 (5 days left) · Perimeter +0.08 · Cap 0.05 floor`), plus `Patrol` and `Investigate (2)` buttons.
- **Harden drawer (control catalogue):** four cards with name, one-line effect, price, coverage, `needs power` chip, `365 days` persistence and `Install`; each card shows `Deterrence after: 0.70x` before the confirm.
- **Install sheet:** site picker (`Yard`, each field, each structure), control picker with profile summary, cost, cash after and the meter before → after; one confirm `Install lighting - $1,800`.
- **Patrol panel:** last patrol day, `deterrence active for 5 more days`, worker picker with availability and `Run patrol - $12`.
- **Alarm inbox row:** time, site, state, `Investigate - $8` and `Dismiss` with `The alarm stays unresolved`; investigation opens a report with respondent, hours, cost, outcome and loss effect.
- **Theft receipt:** loss, cash cap, account, and the factor list with each contribution, reopenable from Records > Security.
- **Primary flow:** a theft warning opens the card → the meter shows `Low` → the player compares two controls → installs one → the meter steps up with the `Why?` entry highlighted → schedules a patrol → an alarm fires → investigates → the next theft receipt credits lighting, locks and the patrol.
- **Empty state:** keep the current sentence and add `Each control trades cost and power for coverage; the meter shows the trade before you buy.`

## Data and server needs

- Project `securityStatusView` into the desk: controls with coverage/expiry, alarms, `patrolDaysRemaining`, `theftDeterrenceFactor`, `theftExposureFactor`, camera list and power state (`farm-security.ts:526-577`).
- Project `SECURITY_CONTROLS` (label, cost, coverage, power, persistence) so the catalogue can price before install (`farm-security.ts:22-53`).
- Add a curated input schema for the security tools (`siteId`, `controlId`, `alarmId`, `hours`) instead of the fallback key list (`input-schema-fallbacks.json`).
- Publish the theft-night factor breakdown from the payment path (`transfers-night.ts:181-250`).
- Return the existing control record on `DUPLICATE_CONTROL` so the error can open it (`farm-security.ts:224-227`).
- Carry patrol and theft history into the records projection (`security-desk.tsx:766-772`).
- Keep coverage, caps and the deterrence formula engine-owned (`farm-security.ts:480-524`).

## Accessibility

- Deterrence is a number and a word (`0.62x - Low`), never colour alone.
- The breakdown is a real list with each factor and its contribution.
- Alarm events are announced and keyboard reachable; each `Investigate` names its site and time.
- The catalogue is a table with headers and readable prices; controls are 44 px targets.
- Sound alarms are optional with a visual equivalent; reduced motion keeps the meter update instant (`juice.ts:14-22`).

## Player mental model and learnability

- **Prerequisites:** the student knows theft exists and that a patrol, lock or camera costs money.
- **Likely misconception:** buying any control removes theft. The meter is a capped product of coverage, patrol recency, exposure and condition, so the `Why?` breakdown must be open before and after a purchase.
- **First success:** install lighting and watch the deterrence factor rise with the cost posted once.
- **Teaching order:** read the meter and its breakdown, install one control, run a patrol, investigate an alarm, read a theft receipt.
- **Safe practice:** a week with no theft where the player can experiment with controls and a patrol before the first loss.

## Usability risks

- **Stacking the same control twice** - prevention: the install checks for an existing control and refuses with it shown; recovery: the card opens the existing control with condition and expiry.
- **Letting the patrol clock lapse unnoticed** - prevention: the panel counts the seven active days and the Inbox warns when stale; recovery: `Run patrol` sits on the warning.
- **Dismissing an alarm by accident** - prevention: `Dismiss` warns that the alarm stays unresolved; recovery: Records > Security reopens it read-only.
- **Trust risk: a coverage figure read as guaranteed protection** - prevention: the meter is labelled a capped deterrence factor, never `% safe`; recovery: the theft receipt credits each factor and states the cap.

## Emotional experience and pacing

- **Before:** vulnerability after a theft warning, mixed with curiosity about the catalogue.
- **During:** planning satisfaction as controls and a patrol come together, then a jolt when the alarm fires.
- **After:** agency - the loss was smaller because of choices the player made - or an honest explanation when it was not.
- **Peak and ending:** investigating the alarm is the peak; the theft receipt is the ending and must credit the plan without blaming the player.

## Juice and feedback moments

- **Deterrence meter rises on install** (level 1): the bar steps up with the factor and the `Why?` entry that caused it highlighted; reduced motion: instant value; sound: none.
- **Alarm arrives** (level 2): an Inbox item and a card pulse with time and site; reduced motion: static card with a badge; sound: optional alarm tone with a visual equivalent.
- **Theft receipt** (level 3, milestone): the loss settles once while each deterrence factor is credited in turn; reduced motion: final breakdown at once; sound: none.

## Open questions

- Should a control's coverage be shown as a percentage or as expected dollars saved per theft night?
- What patrol cadence feels worth the worker hours without becoming a chore?
- Does investigating an alarm need a chance of a false lead to feel real, or would that feel unfair?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what each control does and what it costs.
- [ ] The deterrence meter has a readable breakdown before and after a purchase.
- [ ] A patrol visibly renews deterrence and expires after its window.
- [ ] An alarm has a real investigation outcome, not just a notice.
- [ ] A theft receipt credits the controls that reduced the loss.
- [ ] The same control cannot be installed twice or stack beyond the published cap.
- [ ] A rejected action changes nothing.
- [ ] The install confirm names the control and price and shows the meter after before the cost posts.
- [ ] The deterrence meter is labelled a capped factor, never a safety percentage.
- [ ] A test names the behaviour: a second install of the same control is refused and the existing control is shown.

## Core dependencies (out of scope)

- Control pricing, coverage, caps and the deterrence formula are engine-owned (`farm-security.ts:22-53`, `480-524`).
- The theft-night loss path and its breakdown must be exposed in the journal or observation (`transfers-night.ts:181-250`).
- Patrol recency and alarm outcomes need persisted state (`farm-security.ts:390-479`).
- Duplicate-install refusal and the deterrence cap are engine rules; the engine already refuses duplicates (`farm-security.ts:224-227`), so only the presentation is missing.
- Camera servicing and power come from the automation and power seams (`power-system.ts:186-246`).
