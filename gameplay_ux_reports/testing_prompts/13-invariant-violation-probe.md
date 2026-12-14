# Invariant-violation probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/13-invariant-violation-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a refusal already comes back as a plain "The guard held" banner with the form's values kept and the engine state untouched, and the Integrity desk reconciles a few finance identities, but there is no per-subsystem guard summary, no refusal log, no coverage or trial-balance view and no deliberate-breaking probe.

## What the prompt asks for

- **See the guard:** every impossible attempt is refused with a reason that names the subsystem in farm language, not a stack trace.
- **Try the classic breaks:** looping or over-spanned org chart, a worker supervising beyond rank, an unknown work-order operation, overlapping coverage runs, an unbalanced ledger posting, an over-capacity herd, invalid machinery options, a system running without its domain.
- **Recover cleanly:** after a refusal the session is exactly as it was - no half-applied mutation, no lost form input.
- **Read the record:** the refusal is in the journal with a code a student can understand and a next step.
- **Trust the totals:** money and units never off by one, never negative in a way that mints cash, never silently overflowed.
- **Integrity desk:** a per-subsystem guard status with the last checked tick, plus a refusal log.
- **Before commitment:** the form shows the current limit (span, capacity, coverage); after it, the delta is visibly zero.
- **Warnings:** a limit approaching before the refusal, and never a hidden guard, fallback or unvalidated number.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Integrity summary per subsystem | partial | no | no | `integrity-desk.tsx:244` renders five chain cards plus finance checks; `integrity-desk.tsx:251` says "Link presence only; no solvency or settlement claim" |
| Guard status with last checked tick | no | no | no | No component reads a tick or guard verdict; the chains only count matching record kinds (`integrity-plan.ts:29-55`, `integrity-desk.tsx:145-154`) |
| Refusal names rule, entity and next action | partial | partial | partial | `outcome-banner.tsx:213-231` shows headline, sentence, enabling tool and raw code; no entity or measured/limit numbers |
| Refusal classified as an expected guard | yes | yes | partial | `outcome-banner.tsx:20-32` `HELD_CODES` includes `CAPACITY`, `VALIDATION_ERROR`, `PHASE_NOT_ALLOWED`; headline "The guard held" (`outcome-banner.tsx:34-38`) |
| Engine refuses before committing | yes | yes | yes | `dispatcher.ts:1538-1554` runs `assertStateInvariants` and returns `VALIDATION_ERROR` with reason `INVARIANT_VIOLATION` |
| No half-applied change | yes | yes | yes | Batch rollback snapshots in `session-snapshot.ts:1-66` and `dispatcher.ts:1718`; the UI cannot show the delta though |
| Form keeps its input | yes | yes | n/a | `GameScreen.tsx:509-531` clears `activeAction` only after success (line 528); `choice` survives the error path (`GameScreen.tsx:358-374`) |
| State-unchanged proof ("delta zero") | no | no | no | `PreviewResult` carries `stateChanged` and `changedSections` (`protocol.ts:1240-1248`) but `outcome-banner.tsx` never renders them |
| Ledger check with both sides | partial | partial | no | NAV identity assets − liabilities − NAV (`integrity-desk.tsx:276-315`, `integrity-plan.ts:154-183`); no debit/credit trial balance |
| Coverage overlap drawn as a band | no | no | no | No component reads work-order coverage; the coverage invariant is engine-only (`invariants.ts:172-181`) |
| Try an invalid assignment / work order / transfer / housing move | partial | yes | partial | Specialist tools exist in More tools (`action-catalog.ts:1266-1284`); `HOUSING_CAP_EXCEEDED` is explained (`language.ts:21`); no prefilled probe forms |
| Warning when a limit is near | partial | partial | no | Availability reasons "Not available in this phase" / "Requires …" (`action-catalog.ts:1233-1243`); gauge tones only (`storage-desk.tsx:340-344`) |
| Refusal in the journal with next step | partial | partial | no | `GameScreen.tsx:470-507` journals resolved turns only; a thrown refusal stops at the toast (`GameScreen.tsx:363-370`) |
| Day recap when a tick guard fires | no | no | no | `day-recap-dialog.tsx:23-47` lists cash, messages, alerts and deadlines from `feedback.ts:76-114` |
| Probe summary of attempts and outcomes | no | no | no | No probe mode or attempt list exists |
| Empty state for a quiet session | no | no | no | Nothing frames "no guard has fired" |

Legend: yes = the requirement is met; partial = some evidence exists but the requirement is not fully met; no = no surface exists.

## Gaps

- `src/_astro/src/components/game/integrity-desk.tsx:244` is a record-linking and finance-identity desk, not an integrity console: it has no foundation, scheduler, ledger, livestock, environment or domain rows and no last-checked tick.
- No component renders an invariant verdict. `assertStateInvariants` (`invariants.ts:121`) is enforced in the dispatcher and surfaces only as an error envelope (`dispatcher.ts:1540-1554`).
- `src/_astro/src/components/game/outcome-banner.tsx:213` leads with a headline and sentence but never shows the affected entity, the measured value, the limit or a fix action; the raw code is always printed at line 232-236.
- `src/_astro/src/components/common/states.tsx:91-120` `ErrorState` prints `message (code, requestId)` - accurate for support, jargon for a student.
- `src/_astro/src/game/language.ts:3-30` explains about twenty codes; every other code falls back to a humanized string (`language.ts:32-38`), so `INVARIANT_VIOLATION` reads as "Invariant violation."
- A thrown refusal is not journaled: `recordTurnResult` (`GameScreen.tsx:470`) runs only on a resolved turn, while the catch at `GameScreen.tsx:363-370` pushes a toast and sets `dialogError`.
- The journal is per-browser `localStorage` (`language.ts:80-153`, limit 100 at line 78), so the refusal record is lost with the browser, not kept with the run.
- `src/_astro/src/components/game/day-recap-dialog.tsx:23` has no guard section; `feedback.ts:48-74` computes only cash, inbox, alert and deadline deltas.
- There is no probe affordance: no labelled test mode, no prefilled impossible forms, and `dry_run` support on tools is never surfaced in Guided Farm.
- No coverage band, no trial balance, no housing headroom line showing attempted/cap/overflow together.

## Proposed UX

- **Integrity desk, three zones.** (1) Guard board: one row per subsystem (Foundation, Scheduler, Ledger, Livestock, Environment, Domains) with an icon + word status, the last checked tick, and a "Fix at <desk>" link. (2) Refusal log: every refused attempt this session with code, plain rule, entity ids, numbers and next valid action. (3) Checks: NAV identity, ledger two-sided view, coverage band, housing headroom, domain activation.
- **Probe mode:** a clearly labelled "Probe (test)" toggle that opens a short menu of classic breaks - over-span the org chart, overlap two work orders, post an unbalanced transfer, move 135 head into a 120-head pen. Each opens the normal form prefilled, with a "This is a test - nothing will be applied" ribbon; the attempt runs through preview, never through a committed turn.
- **Refusal receipt:** replaces a bare code with `Rule: housing capacity · Pen A holds 120 head; this move would make 135 · 15 over · Sell or build housing · State unchanged`, with the raw code behind "Technical details".
- **Recovery:** a primary "Fix it" button that opens the relevant desk with the entity preselected, and "Retry with the same values" which keeps every field.
- **Ledger check:** debits and credits side by side with a zero delta row, and a red difference row when they disagree.
- **Coverage band:** one small horizontal band per machine/operator pair with overlapping runs drawn in a hatch, plus a text line naming the overlap in hours.
- **Empty state:** "No guard has fired this session. That is good news, and the checks are still running."

## Data and server needs

- Add a bounded `integrity` block to `DeskViews` (`protocol.ts:931`): guard rows (`subsystem`, `status`, `lastCheckedTick`, `enablingTool`), coverage runs, housing headroom and domain activation.
- Extend `PreviewResult` (`protocol.ts:1240`) or its `details` with `rule`, `subsystem`, `entityIds`, `measured`, `limit`, `nextAction` and a positive `stateUnchanged` flag; keep `changedSections` for developers.
- Project the ledger trial balance (debits, credits, difference) rather than only the NAV residual that `integrity-plan.ts:154` derives client-side.
- Expose refusal envelopes as durable `SessionDetail` data (`protocol.ts:1250`) or an inbox entry so a refusal survives a closed dialog and another browser.
- Reuse the preview endpoint for probe attempts; never route a probe through `submitTurn`.
- Keep the seed redacted; guard detail must not leak RNG seeds or raw stack traces.

## Accessibility

- Keyboard path through the guard rows, the refusal log and each check card; probe attempts are ordinary buttons and forms.
- Status is icon + text + colour: green "clear", amber "flagged", red "failed"; a refusal never relies on red alone.
- Numbers appear in a labelled table with units and tabular figures ("120 head cap · 135 attempted · 15 over").
- Reduced motion: no shake on refusal; the card appears with an outline. `prefers-reduced-motion` already disables `fb-rise` (`global.css:216-227`).
- Every code is paired with a sentence; the code is available but not the headline.

## Player mental model and learnability

- **Prerequisites:** the farm has rules and a ledger; a mistake can be attempted but is never silently accepted.
- **Likely misconception:** a refusal means the game is broken. The refusal card inverts that by naming the rule and showing the state did not move.
- **First success:** trigger one refusal, read it, and recover with the input still in place.
- **Teaching order:** capacity → scheduler overlap → ledger balance → hierarchy → domain activation, each with one probe form.
- **Safe practice:** probe mode is explicitly a test; nothing there can be destructive, and the log keeps every attempt.

## Usability risks

- **A refusal is read as a bug** - prevention: the card states the rule, the numbers and the next action; recovery: the guard board shows the state unchanged.
- **A silent acceptance goes unnoticed** - prevention: the probe summary lists each attempt and whether it was held; recovery: reopen the receipt from the log.
- **Recovery loses the form input** - prevention: preserve every field on refusal (already true, `GameScreen.tsx:528`); recovery: retry starts from the same values.
- **Trust risk: an unvalidated number looks checked** - prevention: every guard row says "not reported" rather than defaulting to pass; recovery: the source record is one link away.

## Emotional experience and pacing

- **Before:** curiosity with a little mischief.
- **During:** tension on each attempt - will it hold?
- **After:** respect when it holds; agency when a real limit is explained.
- **Peak and ending:** the first honest refusal is the peak; the ending is a clean guard board. Remove frustration: never a dead end, always a next step.

## Juice and feedback moments

- **Guard holds** (level 2): the refused row settles with a calm lock chip, not a red shake; reduced motion: static chip; sound: one low quiet note, opt-in.
- **Ledger reconciles** (level 2): the two sides align and the delta reads zero; reduced motion: final numbers; sound: none.
- **Silent acceptance - a finding** (level 3): the row is held with an amber text banner until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should the Integrity desk be a first-class desk for students, or an expert view behind More tools?
- How much of the guard catalogue should a student ever see by name?
- Is a deliberate-breaking exercise a good tutorial chapter, or does it teach the wrong instinct?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every refusal names the rule, the entity and the next valid action.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] No refusal leaves a half-applied state change, and the UI states that positively.
- [ ] The form keeps its input after a refusal.
- [ ] Every guard that fires is attributed to exactly one subsystem.
- [ ] A fallback (if used) is visible rather than silent.
- [ ] Money and units are never off by one or silently overflowed.
- [ ] A refusal survives closing the dialog and can be reopened from the log.

## Core dependencies (out of scope)

- The invariant validators and their clamps are engine authority; the UI displays their verdicts.
- Transactional rollback is dispatcher behaviour; the UI can only show its outcome.
- Any uncovered guard gap is a core finding, not a UI workaround.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `src/_astro/src/components/game/integrity-desk.tsx:244` is a record-linking and finance-identity desk, not an integrity console: it has no foundation, scheduler, ledger, livestock, environment or domain rows and no last-checked tick.
  - No component renders an invariant verdict. `assertStateInvariants` (`invariants.ts:121`) is enforced in the dispatcher and surfaces only as an error envelope (`dispatcher.ts:1540-1554`).
  - `src/_astro/src/components/game/outcome-banner.tsx:213` leads with a headline and sentence but never shows the affected entity, the measured value, the limit or a fix action; the raw code is always printed at line 232-236.
  - `src/_astro/src/components/common/states.tsx:91-120` `ErrorState` prints `message (code, requestId)` - accurate for support, jargon for a student.
  - `src/_astro/src/game/language.ts:3-30` explains about twenty codes; every other code falls back to a humanized string (`language.ts:32-38`), so `INVARIANT_VIOLATION` reads as "Invariant violation."
  - A thrown refusal is not journaled: `recordTurnResult` (`GameScreen.tsx:470`) runs only on a resolved turn, while the catch at `GameScreen.tsx:363-370` pushes a toast and sets `dialogError`.
  - The journal is per-browser `localStorage` (`language.ts:80-153`, limit 100 at line 78), so the refusal record is lost with the browser, not kept with the run.
  - `src/_astro/src/components/game/day-recap-dialog.tsx:23` has no guard section; `feedback.ts:48-74` computes only cash, inbox, alert and deadline deltas.
  - There is no probe affordance: no labelled test mode, no prefilled impossible forms, and `dry_run` support on tools is never surfaced in Guided Farm.
  - No coverage band, no trial balance, no housing headroom line showing attempted/cap/overflow together.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
