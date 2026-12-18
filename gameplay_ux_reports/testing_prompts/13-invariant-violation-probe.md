# Invariant-violation probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/13-invariant-violation-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Integrity desk now catalogues six probe families from real journal witnesses (`integrity-plan.ts:347-378,442-531`), summarizes dispatcher guard locks (`integrity-desk.tsx:231-273`), names each unpublished boundary instead of borrowing a pass (`280-319`), shows enterprise coverage (`326-448`), and reconciles the ledger, NAV, collateral, insurance, futures, lender and carry-over slices (`451-595,1405-1735`); findings are pinned with persisted acknowledge/report (`1153-1224,1287-1305`; `integrity-plan.ts:703-782`), and the action receipt now carries a full itemized `ToolReceipt` plus a witness strip with before=after state, NAV, dedupe, rollback and ignored-argument chips (`action-dialog.tsx:1043-1134`; `outcome-banner.tsx:287-397,469-618`). What is missing is the probe itself: there is no per-subsystem summary with a last-checked tick, no deliberate-attempt path (the dry run is hard-coded `not-published`, `integrity-plan.ts:569-580`), no measured-versus-limit refusal card and no Retry/Fix (only "Do another", `action-dialog.tsx:1127-1131`), no manager-loop picker, no coverage overlap band, and the housing "free" figure can overstate room because it counts one herd and clamps at zero (`entity-choices.ts:179-196`).

## What the prompt asks for

- A per-subsystem integrity summary (foundation, scheduler, ledger, livestock, environment, domains), each green or flagged with the last checked tick.
- Every impossible attempt refused with a farm-language reason naming the rule and the entity, never a stack trace.
- Classic breaks: a looping or over-span org chart, a worker supervising beyond rank, an unknown work-order operation, overlapping coverage runs, an unbalanced ledger posting, an over-capacity herd, invalid machinery options, a system without its domain.
- Recovery after a refusal: no half-applied mutation, no lost form input, and a valid next action offered.
- A refusal record in the journal with a code a student can understand and a next step.
- Totals that never drift by one, mint cash from a negative, or overflow silently.
- The exact values the guard will compare, shown before the attempt: span after the hire, overlap in hours, debit versus credit, head after the move.
- An in-dialog receipt per attempt: held or not, the rule, the unchanged totals, and Retry or Fix; it stays until dismissed and no toast closes it.
- A manager picker grouped by availability, each manager's span shown, and a manager who would close a loop listed disabled with the reason.
- A transfer amount bounded to the source balance with a debit/credit preview, and a housing head stepper bounded to free capacity with current, free and maximum beside it.
- A coverage check that draws overlapping runs on a band so the overlap is visible, not just named.
- An empty state: "No guard has fired this session", while the checks still run.
- Accessibility: icon + text + colour, keyboard path, 360 px stacking, 44 px controls, axe-clean, codes always beside plain sentences.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Integrity summary per subsystem | partial | no | no | `GuardSummary` is lock counters only `integrity-desk.tsx:231-273`; `GuardStateView` carries only `locks` `protocol.ts:4683-4694`; `GuardStrip` sits inside Run details `farm-summary.tsx:114-148,363`; domains have a coverage table `integrity-desk.tsx:326-448`; no foundation/scheduler/environment row and no last-checked tick |
| Refusal with a farm-language reason | partial | partial | no | `OutcomeBanner` explains the code and offers the enabling tool `outcome-banner.tsx:451-463,469-562`; detail rows are raw keys `596-609`; Manual shows the raw code with the server message `preview-ticket.tsx:148-191`; the AI cockpit has job log text only `live-output.tsx:156-186` |
| Exact compared values before the attempt | partial | partial | no | Generic preview details `action-dialog.tsx:506-588`; grouped raw details `preview-ticket.tsx:105-124`; the engine publishes cap/current/requested `registry-livestock-sales.ts:1892-1896` but the dialog renders them as unlabelled rows; the housing free line exists only in the care wizard `season-plan.ts:279-286`; head is bounded only by schema or the herd's own head `action-catalog.ts:2452-2495,2589-2596` |
| In-dialog receipt with Retry or Fix | partial | partial | no | Receipt `action-dialog.tsx:1043-1134`; full itemized `ToolReceipt` `1082-1094`; only "Do another" `1127-1131` and focus lands on Done `game-flows.tsx:316-319`; the enabling-tool button is the only fix `outcome-banner.tsx:552-562`; Manual's last-turn card `PlayScreen.tsx:659-700` |
| Probe catalogue from journal witnesses | yes | no | no | Six families `integrity-plan.ts:347-378`; witness classification `442-531`; probe drawer `integrity-desk.tsx:1920-1993` |
| Dry run without changing state | partial | partial | no | Review invokes the tool on an isolated copy `manager.ts:825-826` and a refusal changes nothing; the probe stays `not-published` `integrity-plan.ts:569-580`; the boundary card says no invalid-order probe exists `integrity-desk.tsx:310-315`; Manual form preview `PlayScreen.tsx:865-896,1001-1023` |
| Boundary verdicts (commit, Night, reload) | partial | no | no | `BoundaryCard` names each boundary as not published `integrity-desk.tsx:280-319`; the nearest tick-stamped record is the History snapshot list `history-desk.tsx:569-651` |
| Guard lock summary | yes | no | no | `GuardSummary` `integrity-desk.tsx:231-273`; HUD `GuardStrip` `farm-summary.tsx:114-148`; History counters `history-desk.tsx:653-695` |
| Findings pinned until acknowledged | yes | no | no | `FindingsCard` `integrity-desk.tsx:1153-1224`; persistence `integrity-plan.ts:703-782`; acknowledge/report `integrity-desk.tsx:1287-1305`; the dry-run gap is always a finding `integrity-plan.ts:645-653` |
| Ledger balance visible | partial | no | no | Trial balance has no debit/credit sides `integrity-desk.tsx:502-535` (`TrialBalanceRowView` is account/type/balance `protocol.ts:1808-1812`); cash difference is exact and shown `integrity-desk.tsx:479-501`; postings show both sides `541-565`; NAV reconciles within one cent `integrity-plan.ts:184` |
| Coverage runs readable | partial | no | no | Zone progress bars and run counts `coverage-receipt.tsx:254-300`; invariant-failure banner `221-234`; no overlap band, and the note says buffer hatch, drift and pest movement are not published `328-334`; hosted on the work-orders desk `work-orders-desk.tsx:456` |
| Over-capacity housing numbers | partial | partial | no | Housing gauge sums all herds `animals-desk.tsx:3197-3207,3289-3324`; care headroom badge `2268-2272`; herd page line `herd-plan.ts:319-327`; the wizard line can overstate free space `entity-choices.ts:179-196` + `season-plan.ts:279-286`; the move refusal publishes capacity/assigned/requested `housing.ts:484-498`; the form's housing option names total capacity only `action-catalog.ts:1825-1841` |
| Hierarchy span visible | partial | partial | no | Span badge `people-desk.tsx:354-358`; rank legend `526-528`; the worker picker groups by availability but carries no span `entity-options.ts:50-138`; `assign_report` exists only as a specialist fallback `action-catalog.ts:2693-2717`; `HIERARCHY_INVALID` has no sentence so it degrades to "Hierarchy invalid." `language.ts:1064-1079` |
| Domain activation visible | partial | partial | no | Active/missing table `integrity-desk.tsx:326-448`; no per-row activate action; Manual filters tools by domain `PlayScreen.tsx:270-274,785-788` |
| Refusal record in journal/inbox | partial | partial | no | Journal explains the code `journal-panel.tsx:183-231`; last-turn receipt `344-402`; inbox refused badge and code `518-595`; Manual inbox `inbox-card.tsx:124-163`; AI log only |
| Empty state | no | no | no | Per-family "Not tried" `integrity-desk.tsx:908-912`; no global "no guard fired" state, and the Findings card can never be empty `integrity-plan.ts:645-653` |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

## Gaps

- **No integrity summary a student can scan.** Guard state is identical-failure locks only (`integrity-desk.tsx:231-273`; `protocol.ts:4683-4694`), and the HUD strip lives one layer down inside Run details (`farm-summary.tsx:363`). Foundation, scheduler, livestock and environment have no state row and nothing carries a last-checked tick; the History snapshots have day/phase/tick but no verdict (`history-desk.tsx:569-651`).
- **The probe cannot be attempted.** The dry-run family is hard-coded to `not-published` (`integrity-plan.ts:569-580`), the boundary card says no invalid-order probe exists (`integrity-desk.tsx:310-315`), and the "Try it" drawer has no attempt control at all (`1920-1993`).
- **The refusal card shows generic rows, not the guard's comparison.** `OutcomeBanner` prints up to twelve detail rows as `detailLabel(key): String(value)` with no units or limit framing (`outcome-banner.tsx:174,218-227,596-609`), and silently drops the rest. The engine's own `capacityHead/assignedHead/requestedHead` (`housing.ts:484-498`) therefore appears as "Capacity head 120 · Assigned head 110 · Requested head 10" without "head" or a next step.
- **A guard refusal is toned as a failure.** `HELD_CODES` misses `HOUSING_FULL`, `HOUSING_CAP_EXCEEDED`, `SPAN_EXCEEDED`, `HIERARCHY_INVALID` and `WINDOW_OVERLAP` while including `VALIDATION_ERROR` (`outcome-banner.tsx:31-71`), so real guards get the destructive headline "That did not go through" (`77-81,121-135`); the toast is always "Turn had problems" and the cue is the failure sound (`GameScreen.tsx:595-600`).
- **No Retry or Fix in the receipt.** The only recovery is "Do another" (`action-dialog.tsx:1127-1131`); Done takes focus (`game-flows.tsx:316-319`); there is no resubmit and no unchanged-totals line except the before=after hash and a cash span when the engine publishes both keys (`action-dialog.tsx:1014-1026`).
- **Drafts never clear after a successful submit.** `clearDraft` is wired only to "Start fresh" (`GameScreen.tsx:1284-1288`) although `drafts.ts:1-4` says a draft lasts until submit; reopening the same action restores old values with "Picked up where you left off" (`action-dialog.tsx:436-445`).
- **The missing dry run is a permanent alarm.** `probeFindings` always returns the dry-run gap (`integrity-plan.ts:645-653`), so Findings always shows an open red finding (`integrity-desk.tsx:1164-1175`) and "Try it" always carries a count (`1360-1367`); the prompt's empty state can never appear.
- **Housing free capacity is not trustworthy.** `housingHeadroom` counts only the selected herd, ignores the other herds in the pen, and clamps a negative to zero (`entity-choices.ts:179-196`); the Animal care wizard prints it as `used/capacity head · free` (`season-plan.ts:279-286`) while the Animals gauge computes occupancy across all herds (`animals-desk.tsx:3197-3207`) - two different answers for the same pen.
- **Hierarchy loops have no visible reason.** `assign_report` is only a specialist fallback (`action-catalog.ts:2693-2717`); the worker picker shows role/skill but no span (`1809-1824`; `entity-options.ts:95-108`); the engine knows it is a cycle (`delegation.ts:220,229-259`) but `HIERARCHY_INVALID` has no `CODE_TEXT` entry and falls back to word-splitting (`language.ts:1064-1079`). Span is a badge on the People card only (`people-desk.tsx:354-358`).
- **Boundary verdicts have no verdict, owner or time.** `BoundaryCard` says "not published" per boundary with a decent reason (`integrity-desk.tsx:280-319`), but no row has a last checked time or a link to the record that owns it.
- **The ledger check has no two sides.** The trial balance is account/type/balance only (`integrity-desk.tsx:502-535`; `protocol.ts:1808-1812`); postings show each side (`541-565`) but there is no totals row, and a one-cent NAV residual is reported as reconciled without being shown (`integrity-plan.ts:184`; `integrity-desk.tsx:1013-1017`). The settlement ticket check has the same one-cent tolerance and hides the difference when it matches (`settlement-preview.ts:374`; `action-dialog.tsx:1182-1208`).
- **Coverage overlap is still not drawn.** The receipt lists zone progress and run counts (`coverage-receipt.tsx:254-300`); runs are never laid on a band and overlap is never measured in hours or acres.
- **A tick guard surfaces as a raw error.** `ErrorState` prints `${message} (${code}, ${requestId})` with no `explainCode` and no retry passed (`states.tsx:100-105`; `GameScreen.tsx:791`), and the day recap has no guard row (`day-recap-dialog.tsx:142-247`); the toast that accompanies it disappears after six seconds (`toast-store.ts:17,42-44`).
- **The phase-lock probe reads only the first lock.** `primaryLock = locks[0]` (`integrity-desk.tsx:1275-1276`) feeds every phase-lock card (`1938-1943`), so other locked tools appear only in the guard summary.
- **The integrity desk still shows raw tool names.** `lock.tool` is rendered in monospace in `GuardSummary` (`integrity-desk.tsx:245`) and in the phase-lock card (`887`), and opportunity rows show the raw tool and enabling tool (`424,431`).

## Proposed UX

- **Integrity summary strip** at the top of the Boundaries tab: one row per subsystem with a worded state (`checked`, `flagged`, `not published`), the last checked day/phase/tick, and a button to the desk that fixes a flag. Keep the probe drawer below it as the evidence layer.
- **Refusal card** for refused calls, replacing the generic banner inside the receipt:
  - the rule in one sentence, with the entity by farm name,
  - a two-column `measured | limit` table with units (`head`, `h`, `$`), fed by the engine's own detail fields,
  - a `Nothing changed` line with the before values (`cash · NAV · head`) and `state before = after`,
  - `Retry` (resubmits the kept values) and `Fix` (opens the enabling tool), with the receipt staying until dismissed.
- **Held vocabulary from the engine:** every guard code gets the amber held treatment and a calm lock chip; only a genuine error gets the red failure treatment.
- **Housing headroom done once:** free = capacity − every herd assigned to that pen, never clamped; show `current 110 · free 10 · max 120 head` beside the head field and set the field's max from it; use the same number in the wizard, the herd page and the Animals gauge.
- **Manager picker:** grouped `Available`, `At span`, `Looping`; each row `Ana Ruiz - span 4/5`; a looping manager stays listed, disabled, with "would create a loop: she reports to this worker" and the nearest valid manager.
- **Probe card copy:** one plain sentence per family for the last attempt and the next step ("Replay held - the same call id posted twice; send it again with a new id"), never only a code; the missing dry run is a labelled server gap, not a destructive finding.
- **Boundary rows:** each with `not published`, the owning record and a last checked time, or a pass/fail when the dispatcher starts publishing one.
- **Coverage band:** a slim horizontal band per order with each persisted run drawn, the overlapping segment hatched, and the overlap labelled in hours and acres.
- **Draft lifecycle:** clear the draft on a successful submit, keep it only after a refusal, and say which one happened.

## Data and server needs

- A guard-status projection per subsystem: name, state, last checked tick, last failure code and the enabling desk. `GuardStateView` today carries only `locks` (`protocol.ts:4683-4694`).
- Boundary-verdict rows from the dispatcher and the Night tick, with the owning record, instead of the prose in `BoundaryCard` (`integrity-desk.tsx:280-319`).
- A dry-run endpoint that publishes a witness, so `probeStatus('dry-run')` can stop returning `not-published` (`integrity-plan.ts:569-580`).
- Trial-balance debit and credit sides (`TrialBalanceRowView` has one balance, `protocol.ts:1808-1812`).
- Coverage run segments, not just the count (`coverageRuns`, `protocol.ts:4659-4668`).
- Housing occupancy per pen: the client only receives `capacityHead` (`entity-choices.ts:156-177`) while the engine already computes occupancy (`housing.ts:458-462`).
- A `stateChanged` flag or an always-present `stateHashBefore`, so a receipt can tell "changed" from "not published" (`protocol.ts:4800-4805`).
- Named measured/limit pairs with units in `details`, rather than camelCase primitives the client relabels (`manager.ts:1016-1058`).
- An engine-owned held/failed classification per code, instead of the hand-maintained list (`outcome-banner.tsx:31-71`).

## Accessibility

- Codes always sit beside a sentence: `explainCode` covers the banner (`outcome-banner.tsx:451-463`) and the journal (`journal-panel.tsx:199`), but raw tool names remain on the integrity desk (`integrity-desk.tsx:245,887`).
- The measured/limit table needs scope headers, tabular figures and a unit on every value; detail rows today have none (`outcome-banner.tsx:596-609`).
- 44 px targets: the number stepper buttons are 40 px below `sm` (`action-inputs.tsx:737,775`) and inputs are `min-h-10` (`749`).
- 360 px: the refusal card must stack the sentence, table and actions in one column; the dialog is already `w-full` with a scroll region (`action-dialog.tsx:308-316,470`).
- Reduced motion: `fb-rise` is suppressed by both the media query and `data-motion` (`global.css:216-221,263-267`), so the refusal card is static already.
- The receipt is `aria-live="polite"` (`action-dialog.tsx:1065`), but focus moves to Done (`game-flows.tsx:316-319`); it should move to the refusal heading or Retry.
- "Not available" never zero: `navResidual` returns undefined when a component is missing (`integrity-plan.ts:157-177`) and the desk says what is missing (`integrity-desk.tsx:1415-1419`) - keep that pattern for housing and guard values.

## Player mental model and learnability

- **Prerequisites:** the farm has rules and a ledger, and a refusal is a rule, not a crash.
- **Likely misconception:** a refusal means the game is broken - or that the green housing gauge means a move will fit. Two different free-space calculations (`animals-desk.tsx:3197-3207` versus `entity-choices.ts:179-196`) make the second misconception likely.
- **First success:** trigger one refusal, understand it, and retry with the input still there.
- **Teaching order:** capacity limit -> coverage overlap -> ledger balance -> hierarchy loop -> domain activation.
- **Safe practice:** practice exists on the Manual front door (`PlayScreen.tsx:435`) but not on the Guided start form (`start-farm-screen.tsx:44-55`); a practice session can be reopened in Guided from "Continue a farm" (`192`).

## Usability risks

- **A refusal is read as a bug** - prevention: the card states the rule, the measured/limit numbers and the next action, and the unchanged state line proves the world is intact; recovery: Retry with the kept values.
- **A real guard is read as a failure** - prevention: held vocabulary from the engine, amber lock chip, no failure sound; recovery: the same card offers the enabling tool. Today `HOUSING_FULL` and `SPAN_EXCEEDED` are red (`outcome-banner.tsx:31-71`).
- **A silent acceptance goes unnoticed** - prevention: pin a moved advisory row as a finding, not just a destructive badge (`integrity-desk.tsx:983-991`); recovery: reopen it from the journal.
- **Recovery keeps stale values** - prevention: clear the draft after success, keep it only after a refusal (`GameScreen.tsx:1284-1288`; `drafts.ts:1-4`); recovery: "Start fresh" already exists (`action-dialog.tsx:436-445`).
- **A truncated detail list is read as the whole delta** - prevention: name the twelve-row cap and link to the journal's full details (`outcome-banner.tsx:174,218-227`; `journal-panel.tsx:403-428`); recovery: the journal keeps the full witness.
- **A value the guard could not compute reads as zero** - prevention: show "not available" with the failed field; `housingHeadroom` currently clamps to 0 (`entity-choices.ts:194`).

## Emotional experience and pacing

- **Before:** curiosity with a little mischief - but the HUD shows no integrity line, so the first attempt is blind (`farm-summary.tsx:363` sits behind Run details).
- **During:** tension on each attempt; the preview shows numbers but not the limit they will be compared with.
- **After:** respect when the guard holds - undermined when a legitimate guard is painted as a red failure and accompanied by the failure cue (`GameScreen.tsx:595-600`).
- **Peak and ending:** the first honest refusal is the peak; the ending should be a clean integrity strip. Remove frustration: the permanent dry-run finding and the six-second toast (`toast-store.ts:17,42-44`) leave no persistent next step, and a tick guard ends on a raw error line (`states.tsx:100-105`).

## Juice and feedback moments

- **Guard holds** (level 2): the refused row settles with a calm lock chip and the unchanged numbers; reduced motion: static chip and numbers; sound: one low quiet note, opt-in (`sfx.ts:48-49`).
- **Ledger reconciles** (level 2): the cash-difference badge reads `reconciled` and the NAV residual reads zero with both sides visible (`integrity-desk.tsx:489-495,1421-1442`); reduced motion: final numbers; sound: none.
- **Silent acceptance is a finding** (level 3): the moved row is pinned with an amber banner until acknowledged (`integrity-desk.tsx:983-991`); reduced motion: same static row; sound: none - it must not feel like a reward.

## Open questions

- Should the integrity strip live on the Farm/HUD as a permanent health line, or stay an expert view inside the office?
- How much of the guard catalogue should a student ever see by name before it becomes a checklist instead of a lesson?
- Is a deliberate-breaking exercise a good tutorial chapter, or does it teach the wrong instinct?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] The integrity summary has one row per subsystem with a state and a last-checked time, or an explicit "not published".
- [ ] Every refusal names the rule, the entity and the next valid action.
- [ ] A guard refusal reads as held, not as a failure, in the banner, the toast and the sound.
- [ ] The refusal card shows the same measured/limit numbers the guard compared, unit-labelled.
- [ ] The form keeps every field after a refusal and Retry resubmits it.
- [ ] A successful submit clears the draft; only a refusal keeps it.
- [ ] No refusal leaves a half-applied state change, and the receipt shows the unchanged totals.
- [ ] Every guard that fires is attributed to one subsystem and links to the desk that fixes it.
- [ ] A fallback or uncomputed value is shown as "not available", never as zero or a pass.
- [ ] The dry-run probe is either runnable with a witness or clearly marked as a server gap, not a permanent red finding.
- [ ] The housing free-capacity number is the same on the wizard, the herd page and the Animals gauge, and is never negative-clamped.
- [ ] At 360 px the refusal card has no horizontal overflow and its controls are at least 44 px; axe reports no serious or critical violations with it open.

## Core dependencies (out of scope)

- The invariant validators and their clamps are engine authority; the UI displays their verdicts, never re-derives them.
- Transactional rollback is dispatcher behaviour (`runner/session-snapshot.ts`); the UI can only show its outcome.
- A missing guard witness (dry run, boundary rows, per-subsystem state) is a core finding to be fixed in the runner, not a UI workaround.
