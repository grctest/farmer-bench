# Farm-security farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/79-farm-security-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a Security tab and desk now exist with installed control records, an alarm inbox, an Incidents card and an inbox-filtered theft log, but deterrence, the patrol clock and power state are explicitly unavailable, there is no site coverage card, patrol card, deterrence breakdown, theft-loss record, power link or season comparison, and an alarm cannot be investigated from the inbox.

## What the prompt asks for

- See the gaps before a theft night: installed controls, open alarms, patrol recency, deterrence, power needs and coverage per site.
- Buy the right control - lighting, alarm, lock or GPS tracker - with site validity, cost, condition and power shown.
- Keep deterrence fresh on a seven-day patrol rhythm and understand what refreshes the clock.
- Answer alarms: raise, investigate and resolve, with a paid response and a bounded record.
- Understand losses: theft severity scaled by deterrence, posted once, never hidden in a vague total.
- Weigh the spend: protected versus unprotected seasons, and avoided losses against control and response cost.
- Always-visible overview, control palette, patrol card, alarm inbox, deterrence breakdown, power link, theft log, season comparison, suggestion cards and journal entries.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See gaps: controls, alarms, patrol age, deterrence, power, coverage per site | partial | partial | partial | `securityStatusView` returns all of it (`src/farmbench/engine/farm-security.ts:507-557`) but is only a tool readout (`src/farmbench/tools/registry/farm-security.ts:119-137`); the desk shows counts, not per-site rows (`src/_astro/src/components/game/security-desk.tsx:234-252`) |
| Buy a control with site validity, cost, condition, power | partial | partial | partial | Catalog is `SECURITY_CONTROLS` (`src/farmbench/engine/farm-security.ts:22-51`); install validates site, power, duplicate and cap (`:196-264`); the form's control picker lists installed record ids, not catalog ids (`src/_astro/src/game/entity-options.ts:70-97`), and site is free text (no site family at `src/_astro/src/game/entity-options.ts:45-62`) |
| Keep deterrence fresh: patrol rhythm and what refreshes it | no | partial | partial | Patrol costs $12 and stamps the site (`src/farmbench/engine/farm-security.ts:267-309`); fresh for 7 days (`:493-500`); the desk marks the clock unavailable (`src/_astro/src/components/game/security-desk.tsx:259-262`) and the patrol button is sliced off (`:277`) |
| Answer alarms: raise, investigate, resolve, paid, bounded | partial | partial | partial | Investigate costs $8 once (`src/farmbench/engine/farm-security.ts:379-427`); cap and prune (`:312-376`); alarm rows are not selectable and have no investigate button (`src/_astro/src/components/game/security-desk.tsx:360-381`) |
| Understand losses: severity x deterrence, posted once, not hidden | partial | partial | partial | `theftNight` posts one once-keyed loss (`src/farmbench/engine/finance/transfers-night.ts:181-257`) times farm-wide `theftDeterrenceFactor` (`:210-212`); the theft alert carries only the event name (`src/farmbench/engine/observe-views.ts:4265-4272`) |
| Weigh spend: protected vs unprotected, avoided loss vs cost | no | no | no | No season comparison exists; all three costs post through `paySecurity` (`src/farmbench/engine/farm-security.ts:174-193`), called from install (`:229-234`), patrol (`:280-285`) and investigation (`:395-400`) |
| Security overview always visible, one row per site | partial | no | no | Security tab exists (`src/_astro/src/components/game/office-dialog.tsx:183-188`); the desk has no site rows or site grouping (`src/_astro/src/components/game/security-desk.tsx:291-351`) |
| Control palette: one card per control with coverage, cost, effect | partial | partial | no | Only installed controls are listed with condition (`src/_astro/src/components/game/security-desk.tsx:294-325`); coverage, cost and power per card are absent from the catalog data on the desk |
| Patrol card with seven-day clock and lapse effect | no | partial | no | `patrolDaysRemaining` exists (`src/farmbench/engine/farm-security.ts:547-548`); the desk shows "Patrol clock: unavailable" (`src/_astro/src/components/game/security-desk.tsx:259-262`) |
| Alarm inbox with one-time investigate at a shown cost | partial | partial | partial | Inbox lists id, open/investigated and site (`src/_astro/src/components/game/security-desk.tsx:353-381`); no severity, time raised, waiting time, $8 cost or per-row action |
| Deterrence breakdown, each factor separately | no | partial | no | Engine publishes one combined factor (`src/farmbench/engine/farm-security.ts:469-503`); the desk says the meter is unavailable (`src/_astro/src/components/game/security-desk.tsx:255-258`) rather than listing factors |
| Theft log: date, site, severity, loss, what changed it | no | no | no | The log is a regex over inbox text (`src/_astro/src/components/game/security-desk.tsx:204-206,411-438`); theft posts to the ledger, which is not an inbox entry (`src/farmbench/engine/finance/transfers-night.ts:218-235`) |
| Power panel link and outage effect | no | partial | partial | Power gates install and deterrence (`src/farmbench/engine/farm-security.ts:207-209,456,490`); the desk gives no link, while `PowerPanel` lives in the Equipment desk (`src/_astro/src/components/game/equipment-desk.tsx:45`) |
| Incident visibility and response | partial | partial | partial | Incidents card reads `context.desks.incidents` (`src/_astro/src/components/game/security-desk.tsx:102-184,405-409`); `remainingActions` are raw playbook ids with no response action (`src/farmbench/engine/observe-views.ts:1729-1749`) |
| Keyboard path, icon+word states, units, reduced motion, glossary | partial | partial | partial | Desk has labelled search and pressed-state buttons (`src/_astro/src/components/game/security-desk.tsx:270-276,304-312`); no reduced-motion or live-region code, and no deterrence, coverage or GPS glossary entry (`src/_astro/src/game/glossary.ts:185-186` is biosecurity only) |
| Empty state | yes | n/a | n/a | "No security controls installed..." (`src/_astro/src/components/game/security-desk.tsx:295-299`), "No alarms or alerts today." (`:356-357`) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported. `n/a` = the mode has no such surface.

## Gaps

- **The search box filters nothing.** `grouped` is computed from the query (`src/_astro/src/components/game/security-desk.tsx:208-215`) but never rendered; the input at `:270-276` is a dead control.
- **Only three security actions appear on the desk.** Quick actions are sorted by availability then label and sliced to 12 (`src/_astro/src/components/game/security-desk.tsx:225-230`) but only three buttons render (`:277`). With all five tools available the labels are "Get security status", "Install security control", "Investigate security alarm", "Raise security alarm", "Run security patrol" (`src/_astro/src/game/action-catalog.ts:1264-1268`), so patrol and raise have no button here.
- **The alarm inbox cannot answer an alarm.** Rows are static text with no selection or investigate verb (`src/_astro/src/components/game/security-desk.tsx:360-381`); the shared prefill helper would put a selected control's record id into `alarm_id` before `site_id` (`:96-99`), and control ids look like `SEC-yard-lighting` (`src/farmbench/engine/farm-security.ts:220`), not alarm ids.
- **The install control picker offers the wrong values.** Entity options are built from records by kind (`src/_astro/src/game/entity-options.ts:70-97`), so `control_id` lists installed control record ids, while the engine accepts only `lighting`, `alarm`, `lock`, `gps_tracker` (`src/farmbench/engine/farm-security.ts:109-111`); choosing one returns `UNKNOWN_PRODUCT` (`src/farmbench/tools/registry/farm-security.ts:30-33`).
- **Site is typed, not picked.** Valid sites are `yard`, structure, field or parcel ids (`src/farmbench/engine/farm-security.ts:113-121`); `buildEntityOptions` has no site family (`src/_astro/src/game/entity-options.ts:45-62`), so every install, patrol and raise form asks for a free-text id.
- **Open-alarm count can disagree with the list.** The badge is `Math.max` of open alarm records and security-related alerts (`src/_astro/src/components/game/security-desk.tsx:46-59`), while the header "Alarms" badge counts investigated records too (`:201,237`).
- **The "theft log" is not a theft log.** It matches `/theft|stolen|break|trespass|alarm/` over inbox text (`src/_astro/src/components/game/security-desk.tsx:204-206`); inbox text is a tool-result summary (`src/_elysia/app/src/sessions/manager.ts:172-193`) capped at 50 entries (`:890`), so a `get_security_status` read can appear as a "theft" row while an actual theft produces none.
- **No deterrence, patrol or power value is shown.** The three `Unavailable` cards give reasons but no enabling action or link (`src/_astro/src/components/game/security-desk.tsx:254-267`); the power reason does not point at the Equipment tab's `PowerPanel` (`src/_astro/src/components/game/equipment-desk.tsx:45`).
- **The Incidents card is not security-specific.** It renders hazard playbooks such as spills and fire from the shared externalities slice (`src/farmbench/engine/observe-views.ts:1689-1749`), including contained ones despite the "No open incidents" copy (`src/_astro/src/components/game/security-desk.tsx:118-124`; the protocol calls them open at `src/_elysia/app/src/protocol.ts:948`), and `floodProtected` counts machines and structures, not controls (`:958-961`, `src/farmbench/engine/observe-views.ts:1750-1758`).
- **Alerts lose their structure.** The inbox stringifies alerts, prints only the message and caps them at eight (`src/_astro/src/components/game/security-desk.tsx:382-399`), so severity and `enablingTool` are dropped; the security alert message itself is tool-name copy, "call investigate_security_alarm" (`src/farmbench/engine/farm-security.ts:580`).
- **Records may silently miss.** The desk depends on generic record walking (`src/_elysia/app/src/sessions/records.ts:178-231`) with an 800-record cap (`:12`); on a large farm, control or alarm records can fall outside the cap with no notice on the desk.

## Proposed UX

- **Security strip in the farm header, only when it matters:** one line when an alarm is open or a patrol has lapsed - `Alarm at yard - investigate $8` or `Patrol lapsed 8 days - deterrence at its floor` - with the enabling verb. Quiet when the farm is quiet.
- **Site coverage card at the top of the Security desk:** one row per valid site (`yard`, structures, fields, parcels per `src/farmbench/engine/farm-security.ts:113-121`) with control icons and condition dots, power state, patrol age, deterrence band, open alarms and the next verb; sort by risk. This replaces the counts-only header (`src/_astro/src/components/game/security-desk.tsx:234-252`).
- **Control palette, separate from installed controls:** one card per `SECURITY_CONTROLS` entry with what it covers, cost, power need, persistence and the effect it adds; the install dialog selects a site from a picker and a control from this palette, not from installed records.
- **Patrol card:** days since patrol, the seven-day clock, the $12 cost and what lapses, with one primary `Run patrol`; feed it from `patrolDaysRemaining` (`src/farmbench/engine/farm-security.ts:547-548`) rather than a dead "unavailable" label.
- **Alarm inbox rows:** site, severity, day raised, waiting time, response cost and one `Investigate` button per row, disabled with a reason when already investigated; keep resolved rows inspectable in a collapsed list with a note that old ones are pruned as new alarms arrive (`src/farmbench/engine/farm-security.ts:323-333`).
- **Deterrence panel:** the combined factor as a number and band with a text summary, then factor rows only for what the engine publishes - control coverage, condition, power availability, exposure from failed perimeter assets, patrol recency - and `not published` for the rest. Never a UI estimate.
- **Theft log fed by a theft notice, not inbox text:** date, site if attributed, severity, deterrence at the time and the posted loss, plus a plain sentence on what lowered it; `Deterrence detail not published` when the engine cannot attribute it.
- **Season comparison as a disclosure:** protected outcomes, control cost, response cost and net, labelled as a comparison of what happened, not a forecast.
- **Power link:** `Power: available` or `Outage - controls not deterring` with a button that opens the Equipment tab's power panel.
- **Primary flow:** see the gap -> install a light at a site -> run a patrol -> answer an alarm -> read the deterrence band -> read the theft log -> compare the season.

## Data and server needs

- Add a bounded `DeskViews.security` slice in `src/_elysia/app/src/protocol.ts:937-982`, built in `src/_elysia/app/src/sessions/observation.ts:611-657` from `securityStatusView` (`src/farmbench/engine/farm-security.ts:507-557`): controls with coverage, powered and days remaining; alarms; open alarms; deterrence and exposure factors; failed perimeter asset ids; global power; per-site patrol days remaining; camera wear.
- Publish the valid site list (`yard`, structure, field, parcel) for pickers, using the same rule as `isValidSecuritySite` (`src/farmbench/engine/farm-security.ts:113-121`).
- Publish the control catalog (`src/farmbench/engine/farm-security.ts:22-51`) so the palette and control select come from the engine, not from installed records.
- Publish a theft notice - event id, site if any, severity, deterrence at the time, raw and posted loss - from `theftNight` (`src/farmbench/engine/finance/transfers-night.ts:204-235`), so the log is not reconstructed from inbox text.
- Decide whether theft should use per-site deterrence: the loss path calls `theftDeterrenceFactor(next)` with no site (`src/farmbench/engine/finance/transfers-night.ts:210-212`) while the status view accepts one (`src/farmbench/engine/farm-security.ts:543`); until then a site number is informational only.
- Expose the alarm cap and pruning rule (`src/farmbench/engine/farm-security.ts:57-60,323-333`) for the inbox footnote.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:80-91`); site, control and alarm ids are player-visible.

## Accessibility

- Keyboard path: map -> Security tab -> site row -> install or patrol dialog -> confirm; focus stays trapped and restored by the office dialog (`src/_astro/src/components/game/office-dialog.tsx:321`).
- Alarm severity, control state and deterrence band need an icon and a word, never colour alone; the current inbox shows only an open/investigated badge (`src/_astro/src/components/game/security-desk.tsx:366-374`).
- Units always: %, days and $, with tabular figures; the desk already uses `tabular-nums` for money and scores (`:82,150-156,341`).
- The deterrence panel must be a table with a text summary; no chart is required to understand it.
- Reduced motion removes the alarm pulse while the alarm stays in text; sound is opt-in. The desk has no motion today, so this is a constraint for the proposed feedback, not a regression.
- Copy at 8th-grade level, with "deterrence", "coverage" and "GPS tracker" explained on first use; no glossary entry exists yet (`src/_astro/src/game/glossary.ts:185-186`).

## Player mental model and learnability

- **Prerequisites:** the student knows theft happens, that locks and lights discourage it, and that alarms need a response.
- **Likely misconception:** that one camera makes a farm safe, and that insurance is security. The deterrence band and the theft log must show that controls, power and patrols combine; the desk currently says it cannot show the deterrence factor at all (`src/_astro/src/components/game/security-desk.tsx:433-436`).
- **First success:** install lighting at a site and see the next alarm resolved with a paid response.
- **Teaching order:** see the gap -> install a control -> patrol -> answer an alarm -> read deterrence -> compare the season.
- **Safe practice:** practice farm with one site; controls are purchases but not irreversible; an alarm can be investigated at a shown cost.

## Usability risks

- **A coverage gap is believed covered** - prevention: per-site rows with a gap icon and a deterrence summary naming the missing factor; recovery: the palette suggests a matching control. Today no site row exists (`src/_astro/src/components/game/security-desk.tsx:291-351`).
- **An alarm is left unanswered** - prevention: inbox rows with severity, waiting time and a one-click Investigate; recovery: the response action is on the row. Today rows are static (`:360-381`).
- **The patrol clock is forgotten** - prevention: days remaining and a warning at the end of the week; recovery: a one-click patrol. Today the clock is unavailable and the patrol button is not rendered (`:259-262,277`).
- **The deterrence number is read as a guarantee** - prevention: label it a factor that lowers risk, not a shield; recovery: the theft log shows losses at high deterrence. The desk shows neither the number nor the log (`:255-258,204-206`).
- **A mistyped site id is rejected without a site list** - prevention: a site picker; recovery: the rejection names the valid sites. Today `UNKNOWN_SITE` returns only `{ siteId }` (`src/farmbench/tools/registry/farm-security.ts:77`).
- **An installed control id is accepted as a control type** - prevention: the catalog select; recovery: `UNKNOWN_PRODUCT` should name the four valid ids. Today the picker offers record ids (`src/_astro/src/game/entity-options.ts:70-97`).

## Emotional experience and pacing

- **Before:** vigilance - the farm is exposed at night; the quiet desk gives no sense of exposure today.
- **During:** tension at an alarm, then purposeful response; the current inbox gives tension without a response verb.
- **After:** relief when the alarm is resolved; resolve when a loss posts - but losses never appear on this desk.
- **Peak and ending:** the peak is a theft prevented by a patrol that was just in time; the ending is the season comparison with losses below control cost. Remove futility: a loss must always explain what to change.

## Juice and feedback moments

- **Control installed** (level 2): the site row lights its icon and the coverage gap closes; reduced motion: static row; sound: a solid latch click, opt-in.
- **Alarm raised** (level 2): the alarm card lands with severity and site; reduced motion: static card; sound: one urgent but low tone, opt-in.
- **Patrol completes** (level 1): the seven-day clock resets with the date; reduced motion: static clock; sound: none.
- **Theft prevented** (level 3): the theft log records a reduced loss and the deterrence band holds; reduced motion: final numbers; sound: a quiet, relieved exhale, opt-in. Not possible until the loss notice exists.

## Open questions

- Should the player ever see the thief, or only the loss and the alarm?
- Is a patrol better as a click or as a small night-time route puzzle?
- Should the Incidents card (hazards, flood protection) live on the Security desk or its own emergency desk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each site shows controls, condition, power, patrol age and coverage gaps.
- [ ] A control shows what it covers, its cost and its power need before install, and the control and site are picked from engine-published lists.
- [ ] An alarm can be investigated once, at a shown cost, from its inbox row, and the resolved record stays inspectable.
- [ ] The deterrence breakdown lists each factor separately - or states which factors are not published.
- [ ] A theft posts once with its severity, deterrence and loss in a theft log, not as filtered inbox text.
- [ ] The season comparison separates control cost, response cost and avoided loss.
- [ ] Any value the engine does not publish - a future theft chance, a hidden thief - shows an honest unavailable state with the enabling action.

## Core dependencies (out of scope)

- Deterrence math, theft generation, severity and loss scaling are engine models; the UI displays their outputs.
- Control catalog, condition, power requirements and alarm caps are engine rules.
- Cash posting, NAV and the Night ordering of theft are engine authority.
- A per-factor deterrence breakdown and an itemized theft notice are not currently published; the UI must show an honest unavailable state rather than a UI estimate.
- The theft path uses farm-wide deterrence while the status view can show per-site deterrence; reconciling them is an engine decision.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`): Work Orders desk with coverage receipt; Day Clock/sleep dialog; Night desk.
- **Still open:**
  - **The search box filters nothing.** `grouped` is computed from the query (`src/_astro/src/components/game/security-desk.tsx:208-215`) but never rendered; the input at `:270-276` is a dead control.
  - **Only three security actions appear on the desk.** Quick actions are sorted by availability then label and sliced to 12 (`src/_astro/src/components/game/security-desk.tsx:225-230`) but only three buttons render (`:277`). With all five tools available the labels are "Get security status", "Install security control", "Investigate security alarm", "Raise security alarm", "Run security patrol" (`src/_astro/src/game/action-catalog.ts:1264-1268`), so patrol and raise have no button here.
  - **The alarm inbox cannot answer an alarm.** Rows are static text with no selection or investigate verb (`src/_astro/src/components/game/security-desk.tsx:360-381`); the shared prefill helper would put a selected control's record id into `alarm_id` before `site_id` (`:96-99`), and control ids look like `SEC-yard-lighting` (`src/farmbench/engine/farm-security.ts:220`), not alarm ids.
  - **The install control picker offers the wrong values.** Entity options are built from records by kind (`src/_astro/src/game/entity-options.ts:70-97`), so `control_id` lists installed control record ids, while the engine accepts only `lighting`, `alarm`, `lock`, `gps_tracker` (`src/farmbench/engine/farm-security.ts:109-111`); choosing one returns `UNKNOWN_PRODUCT` (`src/farmbench/tools/registry/farm-security.ts:30-33`).
  - **Site is typed, not picked.** Valid sites are `yard`, structure, field or parcel ids (`src/farmbench/engine/farm-security.ts:113-121`); `buildEntityOptions` has no site family (`src/_astro/src/game/entity-options.ts:45-62`), so every install, patrol and raise form asks for a free-text id.
  - **Open-alarm count can disagree with the list.** The badge is `Math.max` of open alarm records and security-related alerts (`src/_astro/src/components/game/security-desk.tsx:46-59`), while the header "Alarms" badge counts investigated records too (`:201,237`).
  - **The "theft log" is not a theft log.** It matches `/theft|stolen|break|trespass|alarm/` over inbox text (`src/_astro/src/components/game/security-desk.tsx:204-206`); inbox text is a tool-result summary (`src/_elysia/app/src/sessions/manager.ts:172-193`) capped at 50 entries (`:890`), so a `get_security_status` read can appear as a "theft" row while an actual theft produces none.
  - **No deterrence, patrol or power value is shown.** The three `Unavailable` cards give reasons but no enabling action or link (`src/_astro/src/components/game/security-desk.tsx:254-267`); the power reason does not point at the Equipment tab's `PowerPanel` (`src/_astro/src/components/game/equipment-desk.tsx:45`).
  - **The Incidents card is not security-specific.** It renders hazard playbooks such as spills and fire from the shared externalities slice (`src/farmbench/engine/observe-views.ts:1689-1749`), including contained ones despite the "No open incidents" copy (`src/_astro/src/components/game/security-desk.tsx:118-124`; the protocol calls them open at `src/_elysia/app/src/protocol.ts:948`), and `floodProtected` counts machines and structures, not controls (`:958-961`, `src/farmbench/engine/observe-views.ts:1750-1758`).
  - **Alerts lose their structure.** The inbox stringifies alerts, prints only the message and caps them at eight (`src/_astro/src/components/game/security-desk.tsx:382-399`), so severity and `enablingTool` are dropped; the security alert message itself is tool-name copy, "call investigate_security_alarm" (`src/farmbench/engine/farm-security.ts:580`).
  - **Records may silently miss.** The desk depends on generic record walking (`src/_elysia/app/src/sessions/records.ts:178-231`) with an 800-record cap (`:12`); on a large farm, control or alarm records can fall outside the cap with no notice on the desk.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
