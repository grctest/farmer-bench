# Farm-security - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/79-farm-security-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the strongest "honest absence" pattern of this batch. The Security desk shows installed controls, alarm records and open-alarm counts, a control catalogue and a theft log from the inbox (`src/_astro/src/components/game/security-desk.tsx:758-1021`), a Gate access card that names the theft exposure and deterrence factors the engine publishes (`security-desk.tsx:592-755`, values from `src/farmbench/engine/observe-views.ts:2892-2895`), and three explicit `Unavailable` markers: "Deterrence meter", "Patrol clock" and "Power state" with visible reasons (`security-desk.tsx:827-840`). The Power panel explains generator vs transfer switch (`src/_astro/src/components/game/power-panel.tsx:84`, `:383-392`). Missing: no curated install/patrol/alarm verbs (the tools exist in `src/farmbench/tools/registry/farm-security.ts:18-118` but not in `action-catalog.ts`), no seven-day patrol clock, no deterrence breakdown by factor row, no per-site cost/power/condition preview, and no season protected-vs-unprotected comparison. The gate card itself says per-gate latches and allow-lists are not modelled (`security-desk.tsx:749-752`).

## What the prompt asks for

- **See the gaps:** controls, open alarms, patrol recency, deterrence, power needs and coverage per site.
- **Buy the right control:** lighting, alarm, lock or GPS tracker with site validity, cost, condition and power shown.
- **Fresh deterrence:** patrol on a seven-day rhythm with the refresh rule visible.
- **Answer alarms:** raise, investigate, resolve, with paid response and bounded record.
- **Understand losses:** theft severity scaled by deterrence, posted once, never hidden in a vague total.
- **Weigh spend:** protected vs unprotected seasons, avoided losses vs control and response cost.
- **Deal on one screen:** cost, coverage gained, power need, response cost and deterrence change; Back keeps site and control.
- **Receipt:** seal, site, control/alarm, cost, coverage/deterrence change and clock reset.
- **No invented values:** an unpublished deterrence factor reads "not published", never 0%; no theft forecast is estimated.
- **Bounded site choice:** site picker defaulting to the oldest patrol; owned or unpowered controls disabled with reason.
- **Accessibility:** keyboard, no colour-only status, %, days, $ tabular, 360 px stacked rows, axe-clean.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Security tools exist (install/patrol/alarm/investigate) | no | yes | partial | `farm-security.ts:18-118` engine registry |
| Curated security verbs | no | no | no | No security entry in `action-catalog.ts` |
| Controls / alarms / open counts + catalogue | yes | partial | partial | `security-desk.tsx:805-869` |
| Honest "Unavailable" for deterrence meter, patrol clock, power | yes | partial | no | `security-desk.tsx:827-840` |
| Theft exposure / deterrence factor readout | yes | partial | partial | `security-desk.tsx:600-603`, `:736-748`; values `observe-views.ts:2892-2895` |
| Gate/lock/access state card | yes | partial | no | `GateAccessCard` (`security-desk.tsx:592-755`) |
| Theft log from inbox | yes | partial | partial | `security-desk.tsx:776-777`, `:1001-1021` |
| Power panel link and generator/transfer explanation | yes | partial | no | `power-panel.tsx:84`, `:383-392`; `power-plan.ts` |
| Patrol clock with seven-day rhythm | no | no | no | `Unavailable` marker at `security-desk.tsx:832-835` |
| Deterrence breakdown by factor row | partial | partial | no | `GateAccessCard` lists exposure/deterrence/gate uplift in one line (`:736-748`) |
| Control cost/power/condition preview | no | partial | no | No curated install action; `farm-security.ts:26-27` description exists in engine only |
| Alarm investigate once at shown cost | no | partial | no | `farm-security.ts:102-117` tool; no desk action with cost preview |
| Season protected-vs-unprotected comparison | no | no | no | `season-recap.ts:210-213` has NAV/herd value only |
| In-dialog receipt | yes | yes | no | `ReceiptStage` (`action-dialog.tsx:1043-1112`) |
| Keyboard/360 px dialog foundation | yes | yes | partial | Focus trap `action-dialog.tsx:166`, bottom sheet `:307-316` |

## Gaps

- **No curated security verbs.** The engine registry has `install_security_control`, `run_security_patrol`, `raise_security_alarm` and `investigate_security_alarm` (`farm-security.ts:18-118`), but `action-catalog.ts` has no security entry, so the Security desk's quick actions cannot offer them with cost and consequence previews.
- **Patrol clock is an honest placeholder.** `security-desk.tsx:832-835` says "patrol stamps are not published as records"; there is no seven-day clock or refresh rule.
- **Deterrence meter is an honest placeholder.** `security-desk.tsx:827-831` says the factor is "a tool readout, not a dashboard value"; the Gate card prints it in one muted line (`:736-748`) rather than a factor-by-factor breakdown.
- **Power state is an honest placeholder.** `security-desk.tsx:836-839` says control power is resolved inside the engine; the Power panel covers farm infrastructure (`power-panel.tsx:383-392`), not per-control power.
- **No cost/power/condition preview.** Installing a control cannot be previewed on the desk; the engine description (`farm-security.ts:26-27`) mentions pricing against expected theft loss but no player-facing number is shown.
- **No one-time alarm response on the desk.** `investigate_security_alarm` exists (`farm-security.ts:102-117`) but the desk only lists alarms and notes (`security-desk.tsx:933-1013`).
- **No theft-loss breakdown.** The inbox notes list tools/text (`security-desk.tsx:776-777`, `:1001-1021`); severity, deterrence and posted loss are not assembled into a log row.
- **No season comparison.** `season-recap.ts:210-213` has NAV and herd value, not losses/control cost/response cost/net.
- **Per-gate limits disclosed but not solved.** `security-desk.tsx:749-752` says latches and allow-lists are not modelled, which is honest but leaves those coverage gaps unaddressed.

## Proposed UX

Reuse the Security desk (`office-dialog.tsx:281`), the Gate access card (`security-desk.tsx:592-755`), the Power panel (`power-panel.tsx`), the action dialog/receipt (`action-dialog.tsx:1043-1112`) and the suggestions panel; add no new desk.

- **Security overview** (evolve the existing desk header/strip): one row per site with control icons, condition dots, power state, patrol age, deterrence band, open alarms and one enabling verb; keep the `Unavailable` markers until their data is published, with reasons.
- **Control palette:** one card per control (lighting, alarm, lock, GPS tracker) with coverage, cost, power need and condition; owned or invalid controls disabled with the reason. Wire the existing engine tool (`farm-security.ts:18-62`) through a curated verb so cost/preview/receipt work.
- **Patrol card:** days since last patrol, seven-day clock, cost and what lapses; a site picker defaulting to the oldest patrol (`siteId` alias needed in `entity-options.ts:159-169`). When stamps remain unpublished, keep "patrol clock not published" rather than a fake timer.
- **Alarm inbox:** rows with site, severity, time raised, response cost and a one-time Investigate action (`farm-security.ts:102-117`); investigated records stay inspectable.
- **Deterrence breakdown:** one labelled row per factor - powered/serviced controls, condition, persistence, power availability, patrol recency - with the combined band; an unpublished factor reads "not published", never 0% (pattern in `dairy-plan.ts:434-441`).
- **Theft log:** date, site, severity, posted loss and a plain sentence on what lowered/raised it; reuse inbox notes (`security-desk.tsx:776-777`) with a typed projection.
- **Power panel link:** which controls need power and what happens in an outage (`power-panel.tsx:84`, `:383-392`).
- **Review stage:** cost, coverage gained, power need, response cost and deterrence change on one screen, marked estimate or engine value; Back keeps site and control.
- **Receipt:** seal, site, control/alarm, cost, coverage/deterrence change and clock reset; dismissed by the player.
- **Season comparison:** protected vs unprotected columns with losses, control cost, response cost and net; extend `season-recap.ts:210-213`.
- **Empty state:** "No controls yet. The palette shows what each one covers and the patrol card shows what a patrol costs."

## Data and server needs

- Publish per-site security state: controls with condition/power, open alarms with severity/time/cost, patrol age, deterrence factor and coverage gaps; the engine already computes exposure/deterrence (`observe-views.ts:2892-2895`).
- Publish a factor-by-factor deterrence breakdown with explicit absence; a missing factor stays absent so the card can say "not published" (pattern in `dairy-plan.ts:434-441`).
- Publish patrol stamps with a day so the seven-day clock can be shown; until then keep the honest `Unavailable` marker (`security-desk.tsx:832-835`).
- Publish alarm raise/investigate outcomes with a one-time state and cost (`farm-security.ts:82-117`), and a typed theft-log row with severity, deterrence and posted loss.
- Add a `siteId` alias in `entity-options.ts:159-169` over a published site list; extend `PreviewResult.details` with cost, coverage, power, response cost and deterrence change; `preview-details.ts:4-8` caps keys/depth and strips `seed`.
- Keep deterrence math, theft generation, severity/loss scaling, control catalog/condition/power rules, alarm caps, cash posting, NAV and Night theft ordering engine-owned (`src/farmbench/engine/farm-security.ts`); if no theft forecast or per-site deterrence is published, show an honest unavailable state rather than an estimate.
- Redaction: no seed/model/operator token in previews (`preview-details.ts:8`, `:30`); site/control IDs name-first.

## Accessibility

- Keyboard: map -> Office dialog -> Security desk -> site card -> install/patrol dialog -> confirm; focus trapped (`action-dialog.tsx:166`) and restored, dirty Escape (`:262-271`).
- Control state, alarm severity and deterrence band carry an icon and a word; the `Unavailable` markers are text-first (`security-desk.tsx:63-70`).
- Units always: %, days and $ in tabular figures.
- The deterrence breakdown is a table with a text summary; no chart is required.
- Reduced motion removes the alarm pulse; sound is opt-in (`juice.ts:5-15`).
- 8th-grade copy; deterrence, coverage and GPS tracker explained on first use.
- At 360 px overview rows stack with no horizontal overflow and 44 px control/alarm/patrol targets.
- Axe serious/critical clean; the deterrence band's accessible name states the band word and each factor row its value.

## Player mental model and learnability

- **Prerequisites:** theft happens; locks and lights discourage it; alarms need a response.
- **Likely misconception:** one camera makes a farm safe, and insurance is security. The deterrence breakdown and theft log must show that controls, power and patrols combine.
- **First success:** installing lighting at a site and seeing the next alarm resolved with a paid response.
- **Teaching order:** see the gap -> install a control -> patrol -> answer an alarm -> read deterrence -> compare the season.
- **Safe practice:** practice mode with one site; controls are purchases but not irreversible; an alarm can be investigated at a shown cost.

## Usability risks

- **Coverage gap believed covered** - prevention: site row shows a gap icon and breakdown names the missing factor; recovery: palette suggests a matching control.
- **Alarm left unanswered** - prevention: inbox in the daily view with severity and waiting time; recovery: response action one click.
- **Patrol clock forgotten** - prevention: days remaining and week-end warning; recovery: one-click patrol.
- **Deterrence read as a guarantee** - prevention: label it a risk-lowering factor, not a shield; recovery: theft log shows losses at high deterrence.
- **Control disabled with no reason** - prevention: owned control says "installed" and unpowered site says "no power" on the card; recovery: Power panel link shows the fix.
- **Missing factor reads as zero** - prevention: "not published", never 0% (`dairy-plan.ts:434-441` pattern); recovery: breakdown lists what is measured.
- **Trust risk: raw factors without labels** - prevention: the Gate card's one-line readout (`security-desk.tsx:736-748`) becomes a labelled factor table; recovery: the settled theft log explains the actual loss.

## Emotional experience and pacing

- **Before:** vigilance - the farm is exposed at night.
- **During:** tension at an alarm, then purposeful response; decision surface at level 1 (`juice.ts:11-15`).
- **After:** relief when the alarm is resolved; resolve when a loss posts.
- **Peak and ending:** the peak is a theft prevented by a just-in-time patrol; the ending is the season comparison with losses below control cost. Remove futility: a loss always explains what to change.

## Juice and feedback moments

- **Control installed** (level 2): site row lights its icon and the gap closes; reduced motion: static row; sound: solid latch click, opt-in.
- **Alarm raised** (level 2): alarm card lands with severity and site; reduced motion: static card; sound: one urgent but low tone, opt-in.
- **Patrol completes** (level 1): seven-day clock resets with date; reduced motion: static clock; sound: none.
- **Theft prevented** (level 3, earned): theft log records a reduced loss and deterrence band holds; reduced motion: final numbers; sound: quiet relieved exhale, opt-in.

## Open questions

- Should the player ever see the thief, or only the loss and alarm?
- Is a patrol better as a click or a small night-time route puzzle?
- How much should insurance interact with security, if at all?

## Acceptance criteria

- [ ] A student can install a control and answer an alarm without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] Each site shows controls, condition, power, patrol age and coverage gaps.
- [ ] A control shows what it covers, cost and power need before install.
- [ ] An alarm can be investigated once at a shown cost and the resolved record stays inspectable.
- [ ] The deterrence breakdown lists each factor separately.
- [ ] A theft posts once with severity, deterrence and loss.
- [ ] The season comparison separates control cost, response cost and avoided loss.
- [ ] An unpublished future theft chance or hidden thief shows an honest unavailable state.
- [ ] No raw tool name, JSON or control id appears on the desk; sites/controls are labelled choices.
- [ ] Each control card shows coverage, cost, power need and condition, and a disabled control carries its reason.
- [ ] An unpublished factor reads "not published", never 0 (`security-desk.tsx:827-840` shows the pattern).
- [ ] The review shows cost, coverage, power, response cost and deterrence change, ending in an in-dialog receipt.
- [ ] At 360 px the desk has no horizontal overflow and 44 px targets; Escape restores focus; axe clean.

## Core dependencies (out of scope)

- Deterrence math, theft generation, severity/loss scaling, control catalog/condition/power rules and alarm caps are engine models (`src/farmbench/engine/farm-security.ts`, `src/farmbench/tools/registry/farm-security.ts`); the UI displays their outputs.
- Cash posting, NAV and Night ordering of theft are engine authority.
- If the engine does not publish a theft forecast or per-site deterrence, the UI shows an honest unavailable state rather than a UI estimate. No engine, scoring or catalog change is proposed.
