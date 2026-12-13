# Farm security controls - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-10-farm-security-controls.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported** - the security engine and five tools are real, but the dashboard has no Security card, deterrence meter, control catalogue, patrol or investigation action, and the theft ledger line credits none of the controls that reduced the loss.

## What the prompt asks for

- Make security a catalogue of understandable, priced choices with trade-offs: coverage, power needs, cost and persistence.
- Show one honest deterrence meter that connects controls, patrols and cameras to realized theft loss.
- Make patrol and alarm response active decisions with time and money costs, not passive buffs.
- Show a theft receipt that explains the loss and credits the choices that reduced it.
- Prevent illusion: a control that does not change the loss path is called out, not sold as protection.
- Guided Farm: a `Security` card with a deterrence meter, installed controls and `Patrol` / `Investigate` actions; theft warnings and alarms in the Inbox and on the deadline wall.
- Manual: `More tools` > `Security` with install, patrol, raise alarm, investigate and `get_security_status`.
- AI cockpit: a `Security monitor` with the deterrence breakdown, controls, patrol clock, alarms, the model's calls and the theft line each decision affected.
- Screens: deterrence meter with a `Why?` breakdown, control catalogue, installed list, patrol panel, alarm inbox, investigation report, theft receipt and Records > Security.
- Feedback: cost and meter after install; patrol countdown; one capped loss line with factors; warnings for stale patrol, expiring control, unresolved alarm and missing power.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Security card with deterrence meter | no | no | no | no security desk or tab exists (`office-dialog.tsx` `TABS`/`DESKS`); the only match for "security" in `src/_astro` is unrelated text |
| Control catalogue with cost and coverage | no | partial | no | the engine catalogue is `SECURITY_CONTROLS` (`farm-security.ts:21-51`); tools exist (`registry/farm-security.ts:18-150`) but no catalog action exposes them (`action-catalog.ts`) |
| Install control with preview | no | no | no | `install_security_control` is a Manual tool (`registry/farm-security.ts:22-64`); no preview or confirmation UI |
| Installed controls list with expiry | no | partial | no | controls appear only as generic records (`records-dialog.tsx:79-108`); `securityStatusView` computes days remaining (`farm-security.ts:429-467`, `farm-security.ts:504-557`) but nothing calls it |
| Patrol action and seven-day clock | no | no | no | `run_security_patrol` costs $12 (`farm-security.ts:66-67`, `farm-security.ts:267-309`); no action or countdown UI |
| Alarm inbox with investigate/dismiss | partial | partial | no | open alarms become one high-severity alert (`farm-security.ts:560-597`) shown as a generic line (`journal-panel.tsx:346-362`); no investigate button or dismiss-with-warning |
| Investigation outcome report | no | no | no | `investigate_security_alarm` posts a cost and clears the alert (`farm-security.ts:379-427`); no report is rendered |
| Theft receipt with deterrence contributions | no | no | no | the loss is posted as `Theft loss: <event id>` (`transfers-night.ts:195`); the multiplier is applied but not itemized (`transfers-night.ts:205-216`) |
| Power requirement explained | no | partial | no | install refuses with `POWER_UNAVAILABLE` (`farm-security.ts:207-209`) and the tool maps it to a reason plus `refuel_generator` (`registry/farm-security.ts:44-56`); no UI shows it |
| Duplicate install refused and shown | no | partial | no | the engine refuses `DUPLICATE_CONTROL` (`farm-security.ts:214-216`) but the player sees only a tool error |
| Patrol-stale, expiring-control and unresolved-alarm warnings | partial | partial | no | alarm alerts exist (`farm-security.ts:560-597`); no patrol or expiry warning is projected |
| Records > Security | no | partial | no | the generic records dialog lists control/alarm records (`records-dialog.tsx:79-108`); there is no security grouping or history |
| Security monitor and model calls | no | no | partial | the AI cockpit is a job log/timeline (`AIScreen.tsx:167-213`); no security panel or deterrence view exists |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- There is no player-facing security surface at all: no office tab, card, meter, catalogue, patrol button or alarm action (`office-dialog.tsx` `TABS`).
- The deterrence breakdown is engine-complete but invisible: `securityStatusView` returns controls, open alarms, `theftDeterrenceFactor`, `theftExposureFactor`, `failedPerimeterAssetIds`, `powered`, `patrolDaysRemaining` and cameras (`farm-security.ts:504-557`), and no component consumes it.
- The theft receipt cannot credit the plan: `theftNight` multiplies severity loss by the deterrence factor (`transfers-night.ts:205-216`) then writes a bare memo (`transfers-night.ts:195`), so the student sees a smaller number with no explanation.
- Alarms are text-only: an open alarm is one alert line with `requires`/`enablingTool` (`farm-security.ts:576-587`), but the Alerts tab prints `summaryOf(alert)` and nothing else (`journal-panel.tsx:346-362`); there is no `Investigate` or warned `Dismiss`.
- No patrol clock, no stale warning and no reminder; the seven-day freshness window (`farm-security.ts:495-501`) exists only inside the factor.
- No control expiry warning or removal receipt; persistence is 365 days (`farm-security.ts:28-49`) but there is no removal tool at all in `registry/farm-security.ts`.
- The control and alarm records are buried among hundreds of generic records; there is no Security grouping, no site grouping and no history.
- No action-catalog entries: the five tools (`install_security_control`, `run_security_patrol`, `raise_security_alarm`, `investigate_security_alarm`, `get_security_status`) are reachable only through the Manual tool browser (`registry/farm-security.ts:18-150`).
- Power dependency is invisible until an install is refused (`farm-security.ts:207-209`); the card cannot show which controls need power or whether power is available.
- `explainCode` has no `DUPLICATE_CONTROL`, `POWER_UNAVAILABLE`, `RECORD_CAP_EXCEEDED` or `ALREADY_CONTAINED` copy (`language.ts:3-30`), and `GLOSSARY` has no `deterrence`, `coverage`, `patrol` or `theft exposure` term (`glossary.ts:18-430`).
- Alarm nights already feed neighbour standing (`community.ts:1374-1402`), but nothing in the UI connects an unresolved alarm to that consequence.

## Proposed UX

- **Guided Farm > Security card (Buildings & works or Money desk):** a labelled deterrence bar from `Low` to `High` with the numeric factor, a one-line summary (`Controls and a fresh patrol cut expected theft loss by about 40%`) and a `Why?` expander.
- **Why? breakdown:** a definition list - cameras, each control (coverage × condition), patrol recency, perimeter exposure from fences/gates, cap - each with its contribution and a link to the owning asset.
- **Control catalogue (`Harden`):** cards with name, one-line effect, cost, coverage, power need, 365-day persistence and `Install`; the meter after install is shown before confirming.
- **Installed controls list:** name, site, installed day, expires day, condition, coverage contribution and `Remove` (with a receipt).
- **Patrol panel:** last patrol day, `Deterrence active for 4 more days`, `Run patrol` with cost and worker picker.
- **Alarm inbox:** time, site, `Investigate` and `Dismiss`, where dismiss warns that the alarm stays unresolved.
- **Investigation report:** who responded, hours, cost, outcome and the loss effect on the next theft night.
- **Theft receipt:** severity loss before factors, one line per contribution (lighting, locks, patrol, cameras, fence/gate exposure), the cap and the final loss, with the controls that helped highlighted.
- **Primary flow:** theft warning -> Security card shows `Low` -> open `Why?` -> install lighting (cost and meter after) -> run a patrol -> an alarm fires -> investigate -> next theft receipt credits lighting, locks and the patrol.
- **Manual:** a Security table with controls, sites, expiry, patrol clock, alarms and the deterrence factors, plus `Install`, `Patrol`, `Raise alarm`, `Investigate` and `Status` actions.
- **AI cockpit:** a Security monitor with the breakdown, installed controls, patrol clock, alarms, the model's calls and the theft line each decision affected - read-only and calm.
- **Empty state:** "No security controls yet. Lights, locks, alarms and patrols reduce what a thief can take."

## Data and server needs

- Render `securityStatusView` (`farm-security.ts:504-557`) in the observation slice: controls with coverage and days remaining, alarms, open count, deterrence and exposure factors, failed perimeter ids, powered flag, patrol days remaining and cameras.
- Persist the theft multiplier breakdown (severity loss, each factor, cap, final loss) on the ledger line instead of the bare memo (`transfers-night.ts:195-216`).
- Project patrol recency and control expiry into the deadline/warning list with `enablingTool` (`observe-alerts.ts:860-900`).
- Add catalog actions `security-install`, `security-patrol`, `security-investigate`, `security-dismiss`, `security-status`, `security-remove` with prefillable property keys.
- Expose the install refusal reasons (`DUPLICATE_CONTROL`, `POWER_UNAVAILABLE`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`) as typed data the form can explain (`farm-security.ts:196-264`).
- Add a control-removal path in the engine if the UI is to promise `Remove`; today no tool exists (`registry/farm-security.ts`).

## Accessibility

- Deterrence is a number and a word, not a colour; the bar has an accessible value and the `Why?` list carries each factor.
- The breakdown is a real list; the catalogue is a table with headers and readable prices.
- Alarm events are announced politely and are keyboard reachable; `Dismiss` requires an explicit warned confirmation.
- Sound alarms are optional with a visual equivalent; money and coverage carry units and separators.
- Reduced motion keeps the meter and list updates instant.

## Player mental model and learnability

- **Prerequisites:** the student knows theft exists in the game and that a patrol, a lock or a camera costs money and worker hours.
- **Likely misconception:** buying any control removes theft. The meter is a capped product of coverage, patrol recency, exposure and condition, so the `Why?` breakdown must be open before and after a purchase.
- **First success:** install lighting and watch the deterrence factor rise on the meter with the cost posted once.
- **Teaching order:** read the meter and its breakdown, install one control, run a patrol, investigate an alarm, then read a theft receipt.
- **Safe practice:** a week with no theft event where the player can experiment with controls and a patrol before the first loss.

## Usability risks

- **Stacking the same control twice** - prevention: the install form checks existing controls and shows the current one; recovery: the card opens the existing control with condition and expiry.
- **Letting the patrol clock lapse unnoticed** - prevention: the patrol panel counts down the seven active days and the Inbox warns when stale; recovery: `Run patrol` sits on the warning itself.
- **Dismissing an alarm by accident** - prevention: `Dismiss` warns that the alarm stays unresolved; recovery: Records > Security reopens it read-only.
- **Trust risk: a theft line that cannot be explained** - prevention: every loss lists its deterrence contributions and the cash cap; recovery: the receipt reopens from the ledger at any time.

## Emotional experience and pacing

- **Before:** vulnerability after a theft warning, mixed with curiosity about the catalogue.
- **During:** planning satisfaction as controls and a patrol come together, then a jolt when the alarm fires.
- **After:** agency - the loss was smaller because of choices the player made - or an honest explanation when it was not.
- **Peak and ending:** investigating the alarm is the peak; the theft receipt is the ending, and it must credit the plan without blaming the player.

## Juice and feedback moments

- **Deterrence meter rises on install** (level 1): the bar steps up with the factor and the `Why?` entry that caused it highlighted; reduced motion: instant value; sound: none.
- **Alarm arrives** (level 2): an Inbox item and a card badge with time and site; reduced motion: static card with a badge; sound: an optional tone with a visual equivalent.
- **Theft receipt** (level 3, milestone): the loss settles once while each deterrence factor is credited in turn; reduced motion: final breakdown shown at once; sound: none.
- **Patrol renewed** (level 1): the countdown resets to seven days with the cost line; reduced motion: instant; sound: none.

## Open questions

- Should a control's coverage be shown as a percentage or as expected dollars saved per theft night?
- What patrol cadence feels worth the worker hours without becoming a chore?
- Does investigating an alarm need a chance of a false lead to feel real, or would that just feel unfair?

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

## Core dependencies (out of scope)

- Control pricing, coverage, caps and the deterrence formula are engine-owned (`farm-security.ts:21-51`, `farm-security.ts:469-502`).
- The theft-night loss path and its breakdown must be exposed in the journal or observation (`transfers-night.ts:195-216`).
- Patrol recency and alarm outcomes need persisted state (`farm-security.ts:142-156`).
- Duplicate-install refusal and the deterrence cap are engine rules; the engine already refuses duplicates (`farm-security.ts:214-219`).
- Camera servicing and power come from the automation and power seams (`automation-profiles.ts:161-171`, `power-system.ts:177-190`).
