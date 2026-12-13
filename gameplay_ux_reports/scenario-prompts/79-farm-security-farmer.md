# Farm-security farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/79-farm-security-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the security engine (controls, patrols, alarms, deterrence and theft loss) is implemented and five tools are registered, but the dashboard has no Security desk, control palette, patrol clock, alarm inbox, theft log or deterrence breakdown; only raw tool forms and alarm alert rows exist.

## What the prompt asks for

- See the gaps before a theft night: installed controls, open alarms, patrol recency, deterrence, power needs and coverage per site.
- Buy the right control - lighting, alarm, lock or GPS tracker - with site validity, cost, condition and power shown.
- Keep deterrence fresh on a seven-day patrol rhythm and understand what refreshes the clock.
- Answer alarms: raise, investigate and resolve, with a paid response and a bounded record.
- Understand losses: theft severity scaled by deterrence, posted once, never hidden in a vague total.
- Weigh the spend: protected versus unprotected seasons, and avoided losses against control and response cost.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See gaps: controls, alarms, patrol age, deterrence, power, coverage per site | partial | partial | partial | `securityStatusView` returns controls with coverage and days remaining, alarms, open count, deterrence, exposure, failed assets, power and patrol days (`src/farmbench/engine/farm-security.ts:507-557`); `get_security_status` exposes it (`src/farmbench/tools/registry/farm-security.ts:119-138`); no component reads it, and `v6.security` publishes only camera wear (`src/farmbench/engine/observe.ts:220-226`) |
| Buy a control with site validity, cost, condition, power | partial | partial | partial | `SECURITY_CONTROLS` publishes cost, coverage, power and persistence (`src/farmbench/engine/farm-security.ts:22-51`); `installSecurityControl` validates site, power, duplicate and cap (`:196-264`); the tool is `install_security_control` (`src/farmbench/tools/registry/farm-security.ts:18-62`); `siteId` is free text with no site picker |
| Keep deterrence fresh: patrol rhythm and what refreshes it | no | partial | partial | `runSecurityPatrol` charges $12 and stamps the site (`src/farmbench/engine/farm-security.ts:267-309`); a patrol is fresh for 7 days (`:493-500`); `run_security_patrol` (`src/farmbench/tools/registry/farm-security.ts:63-80`); no clock UI |
| Answer alarms: raise, investigate, resolve, paid, bounded | partial | partial | partial | Raise caps and prunes investigated records (`src/farmbench/engine/farm-security.ts:312-376`); investigate costs $8 and is once-only (`:379-427`); uninvestigated alarms become high alerts (`:560-597`); no alarm inbox |
| Understand losses: severity x deterrence, posted once, not hidden | partial | partial | partial | `theftNight` posts one once-keyed loss (`src/farmbench/engine/finance/transfers-night.ts:181-245`) multiplied by `theftDeterrenceFactor` (`src/farmbench/engine/farm-security.ts:469-503`); the theft event alert is one tick with no amount (`src/farmbench/engine/observe-views.ts:4255-4262`) |
| Weigh spend: protected vs unprotected, avoided loss vs cost | no | no | no | No season comparison exists; controls, patrols and investigations post separate ledger costs (`farm-security.ts:174-193,267-309,379-427`) |
| Security overview always visible, one row per site | no | no | no | There is no Security tab in the Farm Office (`src/_astro/src/components/game/office-dialog.tsx:53-189`) and no Security desk in the desk map (`:191-215`) |
| Control palette: one card per control with coverage and effect | no | partial | no | `SECURITY_CONTROLS` is the palette data (`src/farmbench/engine/farm-security.ts:22-51`); the generic form lists control ids as free text |
| Patrol card with seven-day clock and lapse effect | no | partial | no | Patrol stamp and 7-day freshness (`src/farmbench/engine/farm-security.ts:493-500,547-548`); no card |
| Alarm inbox with one-time investigate at a shown cost | partial | partial | partial | Alerts exist (`src/farmbench/engine/farm-security.ts:560-597`); `investigate_security_alarm` (`src/farmbench/tools/registry/farm-security.ts:101-118`); no inbox, no resolved record view |
| Deterrence breakdown, each factor separately | no | partial | no | The engine returns one combined factor (`src/farmbench/engine/farm-security.ts:469-503,537-556`); only exposure and failed asset ids are separately published (`:86-106`); a UI breakdown would be an invented estimate |
| Theft log: date, site, severity, loss, what changed it | no | no | no | The theft event and ledger row exist (`src/farmbench/engine/events.ts:785-810`, `finance/transfers-night.ts:181-245`); no log surface |
| Season comparison: protected/unprotected, cost, avoided loss | no | no | no | No comparison component or projection |
| Power panel link and outage effect | partial | partial | partial | `power-panel.tsx` exists and `powerAvailable` gates installs and deterrence (`src/farmbench/engine/power-system.ts:236-245`, `farm-security.ts:456,490`); no link from security |
| Alarm cap and pruning explained | partial | partial | partial | Investigated alarms are pruned as new ones arrive (`src/farmbench/engine/farm-security.ts:323-333`); no UI says so |
| Keyboard path, icon+word states, units, table with text summary, reduced motion | no | no | no | No security component; no deterrence, coverage or GPS glossary entry (`src/_astro/src/game/glossary.ts`) |
| Empty state | no | no | no | No surface to be empty |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- There is no Security tab or desk; `securityStatusView` is never projected into `TurnContext` (`src/_elysia/app/src/protocol.ts:931-963`), and `v6.security` carries only camera count and wear (`src/farmbench/engine/observe.ts:220-226`).
- No action catalog entries exist for the five security tools, and no Farm Office tab's tool filter matches them, so they are reachable only through the all-tools dialog (`src/_astro/src/components/game/tool-index-dialog.tsx:86-110`).
- The engine publishes one combined deterrence factor, not the per-factor breakdown the prompt asks for (`src/farmbench/engine/farm-security.ts:469-503`).
- The actual theft loss uses farm-wide deterrence - `theftDeterrenceFactor(next)` with no site (`src/farmbench/engine/finance/transfers-night.ts:210-211`) - even though the status view can show a per-site factor; the UI must not imply site-level protection changes the loss until the engine uses it.
- A theft posts cash and a ledger row but no named, itemized notice; the event alert is one tick and gives no amount (`src/farmbench/engine/observe-views.ts:4255-4262`).
- No patrol clock, alarm inbox, theft log or season comparison exists.

## Proposed UX

- **Security strip (always visible, only when it matters):** one line in the farm header when an alarm is open or a patrol has lapsed - `Alarm open at yard - investigate $8` or `Patrol lapsed 8 days - deterrence at its floor` - with the enabling action. No strip when the farm is quiet.
- **Site badges on the farm board:** a small shield glyph per site with a control count and an alarm dot, and a text legend (`shield = controls · dot = open alarm`). Clicking selects the site.
- **Security tab in the Farm Office (one desk, not a new mode):** a site table - site, controls as icons with condition, power, patrol age, deterrence band, open alarms and the enabling verb - sorted by risk.
- **Control palette (collapsed under the table):** one card per control - what it covers, cost, power need, condition, and the deterrence share it adds. The install dialog uses a site picker and states `coverage +20%`, `power required`, and the duplicate/cap rules before confirm.
- **Patrol card:** days since the last patrol, the seven-day clock, the $12 cost, and what lapses when it runs out. One primary `Run patrol`.
- **Alarm inbox:** site, severity, time raised, waiting time, response cost and one `Investigate` action; resolved alarms stay inspectable in a collapsed `Resolved` list, with a note that old ones are pruned as new alarms arrive.
- **Theft log:** date, site, severity, the posted loss, and a plain sentence on what lowered or raised it - or `Deterrence detail not published` when the engine cannot attribute it.
- **Deterrence panel:** the combined factor as a number and band with a text summary; factor rows only for what the engine publishes (control coverage, exposure, failed assets, power). Missing factors read `not published`, never a UI guess.
- **Season comparison (disclosure):** protected outcomes, control cost, response cost and net, labelled as a comparison of what happened, not a forecast.
- **Empty state:** `No controls yet. The palette shows what each one covers and the patrol card shows what a patrol costs.`
- **Primary flow:** see the gap -> install a light at a site -> run a patrol -> answer an alarm -> read the deterrence band -> read the theft log -> compare the season.

## Data and server needs

- Add a bounded `DeskViews.security` slice in `src/_elysia/app/src/protocol.ts:931-963`, built in `src/_elysia/app/src/sessions/observation.ts:610-653` from `securityStatusView` plus the valid site list (`yard`, structure ids, field ids, parcel ids) and the power state.
- Add the five security tools to the action catalog as Guided actions with site and control pickers, so the forms are not free text (`src/_astro/src/game/action-catalog.ts:42-949`).
- Publish a per-factor deterrence breakdown from the engine, or keep the combined number only and let the UI say `breakdown not published` (`src/farmbench/engine/farm-security.ts:469-503`).
- Publish a theft notice with the event id, site if any, severity, raw loss, deterrence at the time and posted loss, so the log is not reconstructed by the UI (`src/farmbench/engine/finance/transfers-night.ts:181-245`).
- Decide whether the theft path should use per-site deterrence; until then the status view's per-site number is informational only (`farm-security.ts:499` versus `transfers-night.ts:210-211`).
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69-91`); site, control and alarm ids are player-visible.

## Accessibility

- Full keyboard path: map -> Security tab -> site row -> install or patrol dialog -> confirm; focus trapped and restored.
- Control state, alarm severity and deterrence band carry an icon and a word, never colour alone.
- Units always: %, days and $; tabular figures for money.
- The deterrence panel is a table with a text summary; no chart is required to understand it.
- Reduced motion removes the alarm pulse while the alarm stays in text; sound is opt-in.
- Plain copy: "deterrence", "coverage" and "GPS tracker" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows theft happens, that locks and lights discourage it, and that alarms need a response.
- **Likely misconception:** that one camera makes a farm safe, and that insurance is security. The deterrence band and the theft log must show that controls, power and patrols combine.
- **First success:** installing lighting at a site and seeing the next alarm resolved with a paid response.
- **Teaching order:** see the gap, install a control, patrol, answer an alarm, read deterrence, compare the season.
- **Safe practice:** a practice farm with one site; controls are purchases but not irreversible; an alarm can be investigated at a shown cost.

## Usability risks

- **A coverage gap is believed covered** - prevention: the site row shows a gap icon and the deterrence summary names what is missing; recovery: the palette suggests a matching control.
- **An alarm is left unanswered** - prevention: the inbox is in the daily view with severity and waiting time; recovery: the response action is one click.
- **The patrol clock is forgotten** - prevention: days remaining and a warning at the end of the week; recovery: a one-click patrol.
- **The deterrence number is read as a guarantee** - prevention: label it a factor that lowers risk, not a shield; recovery: the theft log shows losses at high deterrence.
- **A mistyped site id is rejected without a site list** - prevention: a site picker from the valid sites; recovery: the rejection names the valid sites.

## Emotional experience and pacing

- **Before:** vigilance - the farm is exposed at night.
- **During:** tension at an alarm, then purposeful response.
- **After:** relief when the alarm is resolved; resolve when a loss posts.
- **Peak and ending:** the peak is a theft prevented by a patrol that was just in time; the ending is the season comparison with losses below control cost. Remove the feeling of futility: a loss always explains what to change.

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
- [ ] The deterrence breakdown lists each factor separately - or states which factors are not published.
- [ ] A theft posts once with its severity, deterrence and loss.
- [ ] The season comparison separates control cost, response cost and avoided loss.
- [ ] Any value the engine does not publish - a future theft chance, a hidden thief - shows an honest unavailable state.

## Core dependencies (out of scope)

- Deterrence math, theft generation, severity and loss scaling are engine models; the UI displays their outputs.
- Control catalog, condition, power requirements and alarm caps are engine rules.
- Cash posting, NAV and the Night ordering of theft are engine authority.
- A per-factor deterrence breakdown and an itemized theft notice are not currently published; the UI must show an honest unavailable state rather than a UI estimate.
- The theft path uses farm-wide deterrence while the status view can show per-site deterrence; reconciling them is an engine decision.
