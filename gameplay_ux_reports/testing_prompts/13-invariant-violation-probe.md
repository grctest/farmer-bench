# Invariant-violation probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/13-invariant-violation-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Integrity desk already catalogues six probe families from real journal witnesses, summarizes dispatcher guard locks, reconciles NAV, collateral, insurance and futures rows, and pins findings with acknowledge/report; but there is no per-subsystem integrity summary, the dry-run probe is permanently "not published", boundary verdicts are explicitly absent, and a refusal still arrives as an outcome banner rather than a card that shows the numbers the guard compared.

## What the prompt asks for

- A per-subsystem integrity summary (foundation, scheduler, ledger, livestock, environment, domains), each green or flagged with the last checked tick.
- Every impossible attempt refused with a farm-language reason naming the rule and entity, never a stack trace.
- Classic breaks: a looping or over-span org chart, a worker supervising beyond rank, an unknown work-order operation, overlapping coverage runs, an unbalanced ledger posting, an over-capacity herd, invalid machinery options, a system without its domain.
- Recovery after a refusal: no half-applied mutation, no lost form input, and a valid next action offered.
- A refusal record in the journal with an understandable code and a next step.
- Totals that never drift by one, mint cash from a negative, or overflow silently.
- The exact values the guard will compare, shown before the attempt: span after the hire, overlap in hours, debit versus credit, head after the move.
- An in-dialog receipt per attempt: held or not, the rule, the unchanged totals, and Retry or Fix.
- A manager picker that keeps a looping manager listed and disabled with the reason.
- A transfer amount bounded to the source balance, and a housing head stepper bounded to free capacity.
- A coverage check that draws overlapping runs so the overlap is visible, not just named.
- Accessibility: icon + text + colour, keyboard path, 360 px stacking, 44 px controls, axe-clean, codes always beside sentences.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Integrity summary per subsystem | partial | partial | no | Guard locks only `integrity-desk.tsx:237-279`; enterprise coverage `integrity-desk.tsx:332-452`; no foundation/scheduler/environment guard rows |
| Refusal with a farm-language reason | yes | partial | partial | `action-dialog.tsx:315-319,512-537,767-787`; `outcome-banner.tsx:468-561`; `language.ts:377-392` |
| Exact compared values before the attempt | partial | no | no | Generic dry-run preview `action-dialog.tsx:457-511`; no measured-versus-limit table per guard |
| In-dialog receipt with Retry or Fix | partial | partial | partial | Receipt stage `action-dialog.tsx:86,443-456,860-970`; journal receipt `journal-panel.tsx:194-252`; only "Do another", money lines capped at 4 (`action-dialog.tsx:905-910`) |
| Probe catalogue from wire witnesses | yes | partial | partial | Families `integrity-plan.ts:340-371`; attempts `435-524`; status `562-573` |
| Dry run without changing state | no | no | no | Hard-coded `not-published` `integrity-plan.ts:567`; finding `638-645`; boundary note `integrity-desk.tsx:316-321` |
| Boundary verdicts (commit, Night, reload) | partial | partial | no | `integrity-desk.tsx:286-325` names each as not published |
| Guard lock summary | yes | partial | no | `integrity-desk.tsx:237-279`; lock shape `integrity-plan.ts:387-393` |
| Findings pinned until acknowledged | yes | n/a | partial | `integrity-desk.tsx:1154-1225`; acknowledge/report `1288-1306`; persistence `integrity-plan.ts:679-775` |
| Ledger balance visible | yes | partial | partial | `integrity-desk.tsx:457-599`; NAV residual `1406-1445`; `finance-desk.tsx:1297-1320` |
| Coverage runs readable | partial | no | no | Coverage receipt with engine invariant pass/fail `coverage-receipt.tsx:181-326`; no overlap band |
| Over-capacity housing numbers | partial | partial | no | `animals-desk.tsx:2868-2884,3072-3098` |
| Hierarchy span visible | partial | partial | no | Span used/limit `people-desk.tsx:353-355`; rank legend `526`; no loop-disabled picker |
| Domain activation visible | partial | partial | no | `integrity-desk.tsx:332-452` |
| Empty state | partial | n/a | n/a | Per-family "not tried" `integrity-desk.tsx:909-913`; no global "no guard fired" state |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

## Gaps

- **No integrity summary a student can scan.** Guard state lists only identical-failure locks (`integrity-desk.tsx:237-279`); enterprise coverage answers "is this domain active", not "did this subsystem's checks pass" (`integrity-desk.tsx:332-452`). Foundation, scheduler, livestock and environment have no row at all.
- **The invalid-order probe cannot be run.** The desk says so plainly (`integrity-desk.tsx:316-321`) and the dry-run family is hard-coded to `not-published` (`integrity-plan.ts:567`), so "try to break it" is a read-only promise with no attempt path.
- **Boundary verdicts are one generic sentence each.** `integrity-desk.tsx:286-325` reports "not published" for tool commit, Night tick and reload without saying what would publish them or which desk owns the record.
- **A refusal is a banner, not a card.** `OutcomeBanner` shows the reason and sometimes a window or policy (`outcome-banner.tsx:468-561`), but never the guard's measured-versus-limit pair (span after the hire, overlap hours, debit versus credit, head after the move).
- **The receipt truncates the numbers that prove nothing changed.** Only four cents fields are shown (`action-dialog.tsx:905-910`) and there is no before/after total line, so "the delta is zero" is asserted by copy, not by figures.
- **No manager picker with a loop reason.** The People desk publishes span (`people-desk.tsx:353-355`) but no picker lists a manager disabled because the assignment would close a loop, and no nearest-valid suggestion.
- **Coverage overlap is not drawn.** `CoverageReceipt` lists zone progress and run counts (`coverage-receipt.tsx:224-293`), and flags an engine invariant failure (`210-223`), but the overlapping runs are never laid on a band.
- **Recovery keeps values but not the retry path.** "Do another" returns to the form (`action-dialog.tsx:449-453`) while `choice` survives; however the receipt has no Retry that re-submits the same values and no Fix that opens the enabling tool.
- **Journal links lead with raw ids.** Refusal receipts link `kind: id` chips (`journal-panel.tsx:304-318`) instead of the farm name of the entity.
- **Disabled controls still hide their reason in places.** The plan button's block is a title attribute plus a muted line (`action-dialog.tsx:795-806`); the housing and span limits are numbers without a "what would make this valid" sentence.

## Proposed UX

- **Integrity summary strip** at the top of the Integrity desk: one row per subsystem with a labelled state (`checked`, `flagged`, `not published`), the last checked day and phase, and a link to the desk where a flag is fixed. Keep the existing probe drawer below it; the strip is the answer to "is the farm honest right now", the drawer is the evidence.
- **Refusal card** in the action dialog receipt, in place of a bare banner:
  - the rule in one sentence ("This pen holds 120 head; the move would make 135"),
  - the entity by name with its kind,
  - a two-column table of measured versus limit for each compared value, unit-labelled,
  - a `Retry` that re-submits the kept values and a `Fix` that opens the enabling tool,
  - a footer `Nothing changed: cash $12,400 · herd 120 head · NAV $310,200` with the before values.
- **Manager picker** on the People desk and the assign form: grouped by available/at span/looping, each row `Ana Ruiz - span 4/5`, and a looping manager rendered disabled with `would create a loop: she reports to this worker` plus the nearest valid manager.
- **Coverage band** inside the coverage receipt: a slim horizontal band per order with each persisted run drawn, the overlapping segment hatched, and the overlap labelled in hours and acres.
- **Transfer form:** the cents field bounded to the source balance, a live `debit $1,000 · credit $1,000 · balances after` block, and a refusal that keeps both account fields.
- **Housing stepper:** head bounded to the pen's free capacity with `current 96 · free 24 · max 120 head` beside it.
- **Probe card copy:** each family shows one plain sentence for its last attempt and the next step ("Replay held - the same call id posted twice; send it again with a new id"), never only a code.
- **Findings empty state:** "No guard has fired this session. That is good news, and the checks are still running." with the last check time.

Primary flow: open Integrity -> read the subsystem strip -> open one flagged row -> read the refusal card -> Retry with the kept values or Fix at the owning desk -> the strip updates and the journal keeps the receipt.

## Data and server needs

- A guard-status projection per subsystem: name, state, last checked tick, last failure code and the enabling desk. Today only `guards.locks` is projected (`context.guards`, used at `integrity-desk.tsx:1276-1277`).
- A boundary-verdict projection from the dispatcher and Night tick: one row per boundary with pass/fail or an explicit "not recorded" and the record that owns it.
- A dry-run endpoint that publishes its witness (the missing piece named in `integrity-plan.ts:638-645`), so `probeStatus('dry-run')` can stop returning `not-published` (`integrity-plan.ts:567`).
- Refusal details with measured/limit pairs per guard family, read from the engine's own numbers rather than re-derived in the dialog.
- Human names for journal record links, so `kind:id` chips (`journal-panel.tsx:304-318`) can read "Bin 3 - corn" with the id in the title.
- Receipt money lines beyond the first four (`action-dialog.tsx:905-910`) and the before/after totals for the unchanged-state line.

## Accessibility

- Keyboard: the probe drawer traps focus and returns it to the "Try it" button; each probe card is reachable in order; the refusal card's Retry and Fix are in tab order after the numbers table.
- Status is icon + text + colour: `held` is a lock chip with the word, `checked` is a check with the word, never red or green alone (`PROBE_CHIP`, `integrity-desk.tsx:841-849`).
- The numbers table uses scope headers and tabular figures; every value carries its unit (`head`, `h`, `$`).
- Reduced motion: a refusal appears as a static card with no shake; the only motion is the existing receipt rise (`fb-rise`, `action-dialog.tsx:881`), which reduced motion suppresses.
- 360 px: the rule, the numbers table and the two actions stack in one column; Retry and Fix are at least 44 px.
- Axe: the card's accessible name is the plain sentence, not the code; the code stays adjacent as text.

## Player mental model and learnability

- **Prerequisites:** the farm has rules and a ledger; a mistake can be attempted but not silently accepted.
- **Likely misconception:** a refusal means the game is broken. The card must invert that by showing the rule and the unchanged totals.
- **First success:** trigger one refusal, understand it, and retry with the input still there.
- **Teaching order:** capacity limit -> coverage overlap -> ledger balance -> hierarchy loop -> domain activation.
- **Safe practice:** Practice mode; the probe drawer is read-only until an attempt is deliberately sent, and a refusal never changes state.

## Usability risks

- **A refusal is read as a bug** - prevention: the card states the rule, the numbers and the next action; recovery: the unchanged totals line proves the state.
- **A silent acceptance is missed** - prevention: the probe summary lists each attempt as held or clear; recovery: the receipt can be reopened from the journal.
- **Recovery loses the form input** - prevention: every field survives a refusal and Retry resubmits it; recovery: the draft restore banner (`action-dialog.tsx:383-396`) is the backstop.
- **A disabled manager hides why** - prevention: the looping manager stays listed with the loop sentence; recovery: the nearest valid manager is suggested in the same row.
- **A value the guard could not compute reads as zero** - prevention: show "not available" with the failed field, as `navResidual` does when a component is absent (`integrity-plan.ts:155-184`); recovery: the journal keeps the unvalidated value.
- **The receipt's four money lines are read as the whole delta** - prevention: the receipt names the cap or shows the totals; recovery: the journal's full details disclosure (`journal-panel.tsx:253-278`).

## Emotional experience and pacing

- **Before:** curiosity with a little mischief - "what happens if I stack this wrong?"
- **During:** tension on each attempt, with the limit visible so the attempt is informed.
- **After:** respect when the guard holds, and agency when the card explains a real limit.
- **Peak and ending:** the first honest refusal is the peak; the ending is an integrity strip with every subsystem accounted for. Remove frustration: never a dead end, always a next step.

## Juice and feedback moments

- **Guard holds** (level 2): the refused row settles with a calm lock chip and the unchanged totals; reduced motion: static chip and numbers; sound: one low quiet note, opt-in.
- **Ledger reconciles** (level 2): the two sides align and the residual reads zero; reduced motion: final numbers; sound: none.
- **Silent acceptance is a finding** (level 3): the row is held with an amber banner until acknowledged; reduced motion: same static row; sound: none - it must not feel like a reward.

## Open questions

- Should the integrity strip live on the Farm desk as a permanent health line, or stay an expert view inside the office?
- How much of the guard catalogue should a student ever see by name before it becomes a checklist instead of a lesson?
- Is a deliberate-breaking exercise a good tutorial chapter, or does it teach the wrong instinct?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The integrity summary has one row per subsystem with a state and a last-checked time, or an explicit "not published".
- [ ] Every refusal names the rule, the entity and the next valid action.
- [ ] The refusal card shows the same measured/limit numbers the guard compared, unit-labelled.
- [ ] The form keeps every field after a refusal and Retry resubmits it.
- [ ] No refusal leaves a half-applied state change, and the receipt shows the unchanged totals.
- [ ] Every guard that fires is attributed to one subsystem and links to the desk that fixes it.
- [ ] A fallback or uncomputed value is shown as "not available", never as zero or a pass.
- [ ] The dry-run probe is either runnable with a witness or clearly marked as a server gap, not a green check.
- [ ] At 360 px the refusal card has no horizontal overflow, and axe reports no serious or critical violations with it open.

## Core dependencies (out of scope)

- The invariant validators and their clamps are engine authority; the UI displays their verdicts, never re-derives them.
- Transactional rollback is dispatcher behaviour (`runner/session-snapshot.ts`); the UI can only show its outcome.
- A missing guard witness (dry run, boundary rows) is a core finding to be fixed in the runner, not a UI workaround.
