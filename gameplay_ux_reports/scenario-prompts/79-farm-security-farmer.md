# Farm security and theft prevention - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/79-farm-security-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a Security desk exists with installed controls, an alarm inbox, a gate-access card that shows the deterrence and exposure factors, a theft log and quick actions for the security tools (`security-desk.tsx:754-1025`, `:585-750`), but the desk simultaneously declares the deterrence meter, patrol clock and power state unavailable (`:824-833`), and there is no control palette with coverage and power, no patrol card, no alarm response action on a row, no deterrence breakdown and no season comparison.

## What the prompt asks for

- **See the gaps:** installed controls, open alarms, patrol recency, deterrence, power needs and coverage per site before a theft night.
- **Buy the right control:** lighting, alarm, lock or GPS tracker, with site validity, cost, condition and power shown.
- **Keep deterrence fresh:** patrol on a seven-day rhythm and understand what refreshes the clock.
- **Answer alarms:** raise, investigate and resolve, with paid response and a bounded record.
- **Understand losses:** theft severity scaled by deterrence, posted once, never hidden in a vague total.
- **Weigh the spend:** protected versus unprotected seasons, avoided losses against control and response cost.
- Screens: Security desk, site coverage card, control palette, patrol card with the seven-day clock, alarm inbox, deterrence breakdown, power panel link, theft log, season comparison, suggestion cards and journal entries.
- One card per control with coverage, cost, power need and condition; an owned or invalid control is disabled with its reason.
- A site picker showing each site's patrol age and cost, defaulting to the oldest patrol.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Security desk entry | yes | yes | partial | Office desk registry `office-dialog.tsx:269`; desk `security-desk.tsx:754-1025` |
| Site coverage card | no | no | no | No security-site slice; gates and locks only on the gate card (`security-desk.tsx:585-750`) |
| Control palette with coverage, cost, power, condition | partial | partial | partial | Installed control list with condition `security-desk.tsx:871-915`; catalog is engine-side (`farm-security.ts:22-51`); buying only through quick actions or the tool index |
| Patrol card with seven-day clock | no | partial | partial | Desk says "patrol clock unavailable" (`security-desk.tsx:824-827`); the engine publishes `patrolDaysRemaining` through `get_security_status` (`farm-security.ts:526-576`) |
| Alarm inbox with severity, time, cost, action | partial | partial | partial | Rows show id, open/investigated and site (`security-desk.tsx:929-963`); no severity, day, response cost or row action |
| Deterrence breakdown per factor | partial | partial | partial | One combined factor on the gate card (`security-desk.tsx:735-742`); the desk also says the meter is unavailable (`:824-833`) |
| Power panel link | partial | partial | partial | "Power state unavailable" card (`security-desk.tsx:828-832`); the working panel lives on the Equipment desk (`equipment-desk.tsx:2673`) |
| Theft log with severity and posted loss | partial | partial | partial | Inbox notes with a raw tool badge (`security-desk.tsx:993-1021`); no severity or posted amount |
| Season comparison of protected vs unprotected | no | no | no | Nothing in `season-recap.tsx:51-120` |
| Install preview with site and control pickers | partial | partial | partial | Generic dialog stages `action-dialog.tsx:86-90`; no curated fields (`action-fields.ts` has no security entry) |
| Investigate an alarm once at a shown cost | no | partial | partial | `investigateSecurityAlarm` engine `farm-security.ts:390-470`; tool `registry/farm-security.ts:104-120`; prefill needs a selected record, and alarm rows are not selectable (`security-desk.tsx:929-963`) |
| Empty state with next step | partial | n/a | n/a | "No security controls installed..." (`security-desk.tsx:864-869`) |
| First-use explanations | partial | partial | n/a | `deterrence` exists (`glossary.ts:545-550`); no coverage, patrol or GPS tracker entry |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- **The desk contradicts itself.** Three cards say the deterrence meter, patrol clock and power state are unavailable (`security-desk.tsx:824-833`), while the gate card below prints the deterrence and exposure factors from the infrastructure slice (`:735-742`, `protocol.ts:2180-2187`, `observe-views.ts:2909-2915`). A student cannot tell which is true.
- **No control palette.** The catalog of four controls with coverage, cost, power need and persistence (`farm-security.ts:22-51`) is never shown; the player sees only what is installed (`security-desk.tsx:871-915`), and the buy verbs hide among the first three quick actions.
- **No patrol card.** The seven-day freshness window (`farm-security.ts:480-525`) and `patrolDaysRemaining` (`:570-573`) exist in the status tool but not on the desk.
- **Alarm rows are inert.** An open alarm shows a badge and a site id (`security-desk.tsx:929-963`) but no severity, raised day, response cost ($8, `farm-security.ts:67`) or Investigate button; the quick action cannot be prefilled because the alarm is not a selectable record.
- **No deterrence breakdown.** The engine returns one combined factor (`farm-security.ts:480-525`); the desk shows a single number with no factor rows and no explanation of what raised or lowered it.
- **No power link.** The outage consequence for controls is stated as unavailable (`security-desk.tsx:828-832`) although `PowerPanel` exists on the Equipment desk (`equipment-desk.tsx:2673`).
- **Theft log is raw.** It filters inbox text by regex and prints the producing tool name (`security-desk.tsx:772-775`, `:1003-1017`), not a theft with date, site, severity and posted loss.
- **No season comparison.** Control cost, response cost and avoided loss are never grouped.
- **The install form has no site or control picker.** `action-fields.ts` has no security entry, and `controlId` would draw from the ecology wildlife controls (`entity-options.ts:250-255`), not the security catalog; `siteId` is free text.
- **No suggestion cards.** Nothing proposes a control for a coverage gap or a patrol before the clock lapses.

## Proposed UX

- **Rebuild the desk around one always-visible overview strip:** per site, control icons with condition dots, power state, "patrol 5 days ago (2 left)", the deterrence band word, open alarms and the next enabling verb. Replace the three "unavailable" cards with this strip and a link to the power panel.
- **Control palette:** one card per control - "Yard and entrance lighting - covers 20% - $1,800 - needs power - lasts 365 days - condition 100%". Owned cards read "Installed day 201" and are disabled; an unpowered site card says "No power - see the power panel" with the link.
- **Patrol card:** "Last patrol day 203 - clock 2 of 7 days left - $12 - when it lapses, theft loss rises". A site picker with each site's patrol age and cost, defaulting to the oldest.
- **Alarm inbox:** rows with severity icon and word, site, day raised, response cost, and one Investigate button that opens a confirm ("Respond for $8?") and keeps the resolved record inspectable with its outcome.
- **Deterrence breakdown:** the combined band from the engine, then the published parts as separate rows - exposure from failed perimeter assets, gate and fence uplift, each control's coverage and condition, patrol freshness - each marked "engine value" or "reference from the catalog" so the UI never re-invents the math.
- **Power panel link:** a card with grid state, generator fuel and hours, and the controls that stop deterring in an outage, linking to the Equipment desk panel.
- **Theft log:** date, site, severity, the loss posted, and one plain sentence on what lowered or raised it.
- **Season comparison:** protected versus unprotected columns with losses, control cost, response cost and net, once the engine aggregates exist.
- **Primary flow:** map -> Security desk -> overview gap -> palette -> Review -> Confirm -> patrol -> alarm -> investigate -> theft log -> comparison.

## Data and server needs

- Project `securityStatusView` (`farm-security.ts:526-576`) - controls, alarms, open alarms, deterrence, exposure, powered, patrol days, camera conditions - into the desk instead of reading it only through a tool.
- Project the security catalog (`SECURITY_CONTROLS`, `farm-security.ts:22-51`) and the valid sites (`isValidSecuritySite`, `:124-133`) so the palette and the site picker are labelled choices.
- Add per-factor deterrence contributions to the engine view (or publish each factor separately) so the breakdown is engine truth.
- Add a theft event projection with site, severity, deterrence at the time and posted loss; today only inbox text exists.
- Add catalog verbs and curated fields for the five security tools (`registry/farm-security.ts:19-139`).
- Project the security season aggregates once the engine scores them; until then the comparison is an honest unavailable card.
- Keep the theft draw and the internal severity roll out of the UI; show only the posted loss and its factors.

## Accessibility

- Keyboard: map -> Security desk -> site row -> install or patrol dialog -> Confirm; focus trapped and restored (`action-dialog.tsx:215-228`).
- Control state, alarm severity and deterrence band carry an icon and a word, never colour alone.
- Units always: %, days and $ with tabular figures for money.
- The deterrence breakdown is a table with a text summary; no chart is required.
- At 360 px overview rows stack with no horizontal overflow and control cards, alarm rows and the patrol button keep 44 px targets.
- Reduced motion removes the alarm pulse; the alarm text remains. Sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** theft happens, locks and lights discourage it, and alarms need a response.
- **Likely misconception:** "One camera makes a farm safe, and insurance is security." The deterrence breakdown and the theft log must show that controls, power and patrols combine.
- **First success:** installing lighting at a site and seeing an alarm resolved with a paid response.
- **Teaching order:** see the gap, install a control, patrol, answer an alarm, read deterrence, compare the season.
- **Safe practice:** practice mode with one site; controls are purchases but not irreversible; an alarm can be investigated at a shown cost.

## Usability risks

- **A coverage gap is believed covered** - prevention: the site row shows a gap icon and the breakdown names the missing factor; recovery: the palette suggests a matching control.
- **An alarm is left unanswered** - prevention: the inbox is in the daily view with severity and waiting time; recovery: one-click response.
- **The patrol clock is forgotten** - prevention: days remaining and a warning at the end of the week; recovery: a one-click patrol.
- **Trust risk: the deterrence number is read as a guarantee, or as two different numbers** - prevention: label it a factor that lowers risk, show one number from one source, and mark engine values versus catalog references; recovery: the theft log shows losses at high deterrence.
- **A control is disabled with no visible reason** - prevention: an owned control says "installed" and an unpowered site says "no power" on the card; recovery: the power panel link shows the fix.
- **A missing deterrence factor reads as zero** - prevention: an unpublished factor shows "not published", never 0%; recovery: the breakdown lists what is actually measured.

## Emotional experience and pacing

- **Before:** vigilance - the farm is exposed at night.
- **During:** tension at an alarm, then purposeful response.
- **After:** relief when the alarm is resolved; resolve when a loss posts.
- **Peak and ending:** the peak is a theft prevented by a patrol that was just in time; the ending is the season comparison with losses below control cost. Remove the feeling of futility: a loss should always explain what to change.

## Juice and feedback moments

- **Control installed** (level 2): the site row lights its icon and the coverage gap closes; reduced motion: static row; sound: a solid latch click, opt-in.
- **Alarm raised** (level 2): the alarm card lands with severity and site; reduced motion: static card; sound: one urgent but low tone, opt-in.
- **Patrol completes** (level 1): the seven-day clock resets with the date; reduced motion: static clock; sound: none.
- **Theft prevented** (level 3): the theft log records a reduced loss and the deterrence band holds; reduced motion: final numbers; sound: a quiet, relieved exhale, opt-in.

## Open questions

- Should the player ever see the thief, or only the loss and the alarm?
- Is a patrol better as a click or as a small night-time route puzzle?
- How much should insurance interact with security, if at all?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each site shows controls, condition, power, patrol age and coverage gaps.
- [ ] A control shows what it covers, its cost and its power need before install.
- [ ] An alarm can be investigated once, at a shown cost, and the resolved record stays inspectable.
- [ ] The deterrence breakdown lists each factor separately.
- [ ] A theft posts once with its severity, deterrence and loss.
- [ ] The season comparison separates control cost, response cost and avoided loss.
- [ ] Any value the engine does not publish - a future theft chance, a hidden thief - shows an honest unavailable state.
- [ ] No raw tool name, JSON or control id appears on the security desk; sites and controls are labelled choices.
- [ ] Each control card shows coverage, cost, power need and condition, and a disabled control carries its reason.
- [ ] The deterrence breakdown lists each factor separately, and an unpublished factor reads "not published", never 0.
- [ ] The review shows cost, coverage, power, response cost and deterrence change before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px the desk has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the site row.

## Core dependencies (out of scope)

- Deterrence math, theft generation, severity and loss scaling are engine models (`farm-security.ts:480-525`, `finance/transfers-night.ts:20`); the UI displays their outputs.
- Control catalog, condition, power requirements and alarm caps are engine rules (`farm-security.ts:22-66`).
- Cash posting, NAV and the Night ordering of theft are engine authority.
- If the engine does not publish a theft forecast or a per-site deterrence breakdown, the UI shows an honest unavailable state rather than a UI estimate.
