# Bankruptcy terminal freeze - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/13-bankruptcy-terminal-freeze-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - bankruptcy is detected from four named causes (`scoring.ts:1815-1838`), the dispatcher blocks non-read-only calls and the clock freezes (`dispatcher.ts:1275-1296`, `:1714-1725`, `phase-advance.ts:319-325`), and scoring resolves `bankrupt` over any caller outcome (`scoring.ts:1327-1329`), but the Guided Farm shows a generic status and a recap titled "Season complete" with a rank fanfare - there is no terminal banner, plain-language reason, blocked-action card, three-way outcome table, override probe or terminal report.

## What the prompt asks for

- The terminal status and bankruptcy reason in ordinary words, on the day it happens.
- No posting, sale or settlement changes cash or the ledger after the terminal moment.
- Reads stay open so the player can understand what happened.
- The live run, the persisted snapshot and the scoring outcome say the same thing.
- A caller-supplied "completed" outcome cannot replace bankruptcy.
- A terminal report with reason, final cash, final NAV and blocked calls.
- A terminal banner, blocked-action card, outcome consistency table, override probe and final report.
- Every disabled settlement control names the terminal reason and what still works, on its face.
- A persistent receipt ("Bankrupt - loan payment short by $X on day 214 - cash $Y, NAV $Z") with blocked calls, until dismissed or exported.
- A calm tone: no red flash, no failure sound by default; reason as a full sentence; outcome agreement as icon + word.
- Keyboard path with Why and Report first, disabled controls focusable and explaining themselves, Escape returning focus; 360 px stacking; 44 px targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Terminal status shown plainly | partial | partial | partial | Status badge (`farm-summary.tsx:307`); session status disables buttons (`PlayScreen.tsx:252-256`, `:599-615`); outcome row (`RunDetail.tsx:153`) |
| Bankruptcy reason in words | partial | no | partial | Raw reason title-cased in the Finance KPI (`office-dialog.tsx:317-330`) and the Money tab (`integrity-desk.tsx:580-595`) |
| No settlement after the end | partial | partial | no | Engine guards (`dispatcher.ts:1275-1296`); no disabled control carries a reason in Guided Farm |
| Reads stay open | partial | partial | partial | `isTerminatedCallBlocked` keeps `get_*` and `reflect` (`invoke-guards.ts:20-30`) |
| Live, snapshot and score agree | no | no | partial | Score outcome in the report (`RunDetail.tsx:251-258`); no side-by-side table |
| Override cannot win | partial | no | no | Engine resolves it (`scoring.ts:1327-1329`); no player-visible probe |
| Terminal report and export | no | no | no | No terminal report or export control |
| Persistent receipt | no | no | no | No banner or receipt at the terminal moment |
| Calm, non-blaming tone | partial | partial | partial | Recap uses a celebration header instead (`season-recap.tsx:80-103`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The session status for bankruptcy is `completed`, the same as a farm that reached the horizon: `sessionStatusForOutcome` maps both to `completed` (`manager.ts:168-181`), so the client cannot tell them apart from status alone.
- Because of that mapping, `seasonRecapDue('completed')` is true (`season-recap.ts:61-68`) and the recap opens with the heading "Season complete" and a `fb-fanfare` rank line ("You finish the season as …") (`season-recap.tsx:80-103`). A bankrupt season is presented as a successful one; the Outcome gate row is buried far below (`season-recap.ts:237`, `:270-290`).
- There is no terminal banner in the Guided Farm HUD. The action dock stays live after bankruptcy; the player learns the season is over by having a call rejected with `BANKRUPT` (`outcome-banner.tsx:50`, `language.ts:45`).
- The reason is a code, not a sentence. `bankruptcyReason` returns `loan_default`, `payment_failure_cascade`, `insolvent` or `persistent_negative_cash` (`scoring.ts:1819-1836`); the UI shows `Loan default` and a detail line "Engine bankruptcy reason" (`office-dialog.tsx:323-325`). No loan id, amount or shortfall is named, though the forced-window deadline computes a gap and affected ids (`scoring.ts:1854-1876`) and the observation does not publish them.
- Final cash and final NAV are not in any terminal surface; the recap lists cash, debt and NAV as ordinary rows mixed with weather and inputs (`season-recap.tsx:143-158`).
- The `bankruptcyReason` field is `string | null` and `null` means solvent (`protocol.ts:1675-1676`); there is no `unavailable` value, so a missing reason cannot be distinguished from a clean farm - the Money tab can only say "Not published" for the whole ledger slice (`integrity-desk.tsx:479-483`).
- The blocked-action explanation is not published: the Money tab says so (`integrity-desk.tsx:591-594`), and the disabled controls carry no reason text.
- No three-way table exists: the snapshot's ledger reason, the dispatcher's `BANKRUPT` refusal and the score's `outcome` are never shown side by side with one expected value.
- The override probe has no surface; the resolution logic is engine-internal (`scoring.ts:1327-1329`).
- No terminal report and no export; the recap's only actions are Close and Start a new season (`season-recap.tsx:197-204`).
- The `session_completed` event already carries the `outcome` (`protocol.ts:4323-4330`), so the client has the word `bankrupt` available and chooses not to use it in the heading.

## Proposed UX

- **Terminal banner** at the top of the Guided Farm HUD on the day it happens: `Season ended: bankruptcy` in a quiet card, then one full sentence - "Cash was short by $X on the loan payment due day 214." - plus final cash, final NAV and a `season over` label. No red flash.
- **Blocked-action card**: every settlement control after the terminal moment is visibly disabled and says why on its face ("Season is over - settlement is closed"), and the card lists what still works ("Read the status", "Open the report").
- **Outcome consistency table** (Integrity desk > Boundaries): three rows - Snapshot, Dispatcher, Scoring - each with its value and one worded verdict (`agree` / `disagree`). A disagreement is a red finding with all three values, never a colour alone.
- **Override probe** (labelled test): supply `completed`, then show `Supplied: completed` beside `Resolved: bankrupt` and the winner named ("The engine outcome wins").
- **Final report** with the terminal outcome on top: reason sentence, day, final cash, final NAV, the blocked calls, and the three views. Export copies it; Start a new season is one button with the same ruleset by default.
- **Season recap variant** for bankruptcy: heading `Season ended - bankrupt`, neutral tone, no rank fanfare, the money rows first, and a link to the terminal report. Celebration stays for a profitable finish only.
- **Primary flow:** notice the banner -> read why -> try a settlement and see it disabled with a reason -> open the three-way table -> run the override probe -> export the report or start a new season.
- **Empty state:** "No terminal season yet. This report appears when a season ends."

## Data and server needs

- Publish the terminal outcome on the live session view (`SessionView`), not only in the `session_completed` SSE event (`protocol.ts:4323-4330`), so the banner survives a reload.
- Add a plain-language cause: map the reason code to a sentence, and publish the loan id, the shortfall cents and the due day when the engine has them (`scoring.ts:1819-1876` computes a forced-window gap and ids, but they are not on the wire).
- Make `bankruptcyReason` express `unavailable` (`protocol.ts:1675-1676`) rather than overloading `null`.
- Add a terminal block to the run report: `{reason, day, finalCashCents, finalNavCents, blockedCalls[]}` from the latest snapshot and the dispatcher guard.
- The three-way table needs the persisted score `outcome` (`SeasonAttemptView.outcome`, `protocol.ts:604-615`) beside the snapshot reason and the dispatcher refusal.
- The override probe needs a read-only route that returns the resolved outcome for a supplied one; the resolution itself stays in `scoring.ts:1327-1329`.
- `redactSeeds` already handles the bankrupt score path (`redact.ts:180`); no redaction change.

## Accessibility

- The terminal tone is calm and plain; no red flash and no failure sound by default.
- The reason is one full sentence with the loan and amount named.
- Outcome agreement is icon + word, never colour alone.
- The banner's Why and Report actions come first in tab order; disabled settlement controls stay focusable and read their reason; Escape closes the report and returns focus to the banner.
- 360 px: the three-row outcome table stacks view over outcome with no horizontal scroll; the report and new-season buttons are 44 px targets.
- Money is tabular with units; the shortfall is signed and labelled.
- Reduced motion: the banner is static; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a season can end in failure and that debts come due.
- **Likely misconception:** "bankruptcy is just a negative balance and play continues" - the banner says the season is over and the disabled controls agree.
- **First success:** reading the reason and knowing exactly what still works.
- **Teaching order:** banner -> reason -> blocked action -> three-way consistency -> override probe.
- **Safe practice:** none - terminal is terminal - but a practice season can be started in one click with the same ruleset.

## Usability risks

- **A settlement still moves cash** - prevention: disabled controls with a visible reason; recovery: file the finding with cash before and after.
- **Different outcomes in different views** - prevention: the consistency table; recovery: keep all three values and report.
- **A caller override wins** - prevention: the override probe shows the resolved outcome; recovery: report the mismatch.
- **Trust risk: a "bankrupt" banner with a score that says completed** - prevention: the three-way compare; recovery: the terminal report.
- **Settlement buttons look enabled until clicked** - prevention: visibly disabled with the reason on the face; recovery: the blocked-action card lists what still works.
- **A missing outcome is read as "completed"** - prevention: "unavailable" as its own value in all three rows; recovery: the export names the gap rather than filling it.

## Emotional experience and pacing

- **Before:** resignation - the season was hard.
- **During:** clarity as the reason and the remaining options are laid out.
- **After:** closure when all three views agree.
- **Peak and ending:** the peak is the three views agreeing; the ending is a clean final report and an offer to start again. Remove shame and ambiguity.

## Juice and feedback moments

- **Terminal banner** (level 1): a quiet static card, no flash; reduced motion: same; sound: none.
- **Settlement blocked** (level 1): a firm "closed" stamp on the disabled control; reduced motion: same; sound: none.
- **Three views agree** (level 2): one outcome line across the table; reduced motion: static; sound: one soft tone, opt-in.

## Open questions

- Should bankruptcy be framed to students as failure, a lesson, or both?
- Should final NAV be shown at the terminal moment, or only in the report?
- What is the right tone - neutral, supportive, or direct?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The bankruptcy reason is shown in plain language at the terminal moment.
- [ ] Settlement calls cannot change cash or the ledger after bankruptcy.
- [ ] The snapshot, dispatcher and scoring outcomes agree, or the disagreement is a finding.
- [ ] A caller-supplied "completed" outcome cannot override bankruptcy, and the probe shows it.
- [ ] An unavailable outcome says "unavailable", never "completed".
- [ ] The banner names the reason, the loan and the shortfall in one sentence, on the day it happens.
- [ ] Every settlement control after the terminal moment is disabled with a visible reason and moves no numbers.
- [ ] The outcome table shows snapshot, dispatcher and scoring side by side with a worded verdict.
- [ ] The season recap does not celebrate a bankrupt season as "Season complete".
- [ ] A test would fail if a settlement changed cash after bankruptcy.

## Core dependencies (out of scope)

- Bankruptcy detection, terminal call guards and scoring are engine authority (`engine/scoring.ts`, `runner/dispatcher.ts`); the UI displays one resolved outcome and never decides it.
- The persisted terminal snapshot belongs to the store; the table compares what it says with the live and scored values.
- The loan id, shortfall and due day must be published by the engine before the banner can name them.
- If the terminal outcome is not published, the report keeps an honest unavailable state.
