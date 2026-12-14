# Fail-fast invariant - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/01-failfast-invariant-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine funnels run creation, tool commits, Night ticks and reloads through one invariant hub (`invariants.ts:121`, `facade.ts:218`, `:278`, `:337`, `dispatcher.ts:1540-1550`), and the dashboard has NAV residual, link-chain, duplicate-id, collateral, insurance and futures cards plus a per-run verify view (`integrity-desk.tsx`, `RunDetail.tsx:188-200`), but there is no Mutation Gate card, boundary map, labelled probe, enforced/advisory split or seeded audit bundle.

## What the prompt asks for

- A boundary map listing Tool commit, Night tick and Reload, each with the check it runs and its last verdict.
- A player-caused rejection stopped before anything changes, with a plain reason and the failing field.
- Assurance that the Night settlement is checked after its mutations, not before.
- Assurance that a reloaded save is validated before the player can act on it.
- An advisory (log-only) boundary labelled in the same words as a finding, never shown as green.
- A seeded 365-day audit producing a readable bundle with each boundary checked, each rejection recorded, and no silent pass.
- Never hiding a skipped boundary, a check with no live caller, or a swallowed rejection.
- A Mutation Gate card on the Integrity desk, a boundary drawer and a state-checks section in the run report.
- Brief Manual boundary list and verdict form, and brief AI-cockpit rejected-call rows with boundary id, code and state delta.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Boundary map with three rows and verdicts | no | no | no | `integrity-desk.tsx:210-273` shows five link-chain cards; no boundary list exists, and `assertStateInvariants` returns `void` (`invariants.ts:121`) so there is no structured verdict to show |
| Watch a rejection before state changes | partial | partial | partial | `dispatcher.ts:1540-1550` validates the candidate state and returns a rejected envelope without committing; `action-dialog.tsx:264-357` renders preview results |
| Plain reason and failing field | partial | partial | partial | The rejection carries `reason: 'INVARIANT_VIOLATION'` and the thrown message (`dispatcher.ts:1544-1550`); `language.ts:7` still shows "Some values were not accepted." for a validation error |
| Night checked after mutations | no | partial | no | `endPhase` validates when `run.state.clock.phase === 'night'` (`facade.ts:330-340`); nothing in the UI reports a Night verdict |
| Reload validated before play | no | no | no | `restoreRun` asserts invariants before returning (`facade.ts:260-281`) and persisted reads are shape-checked (`persisted-json.ts:106-198`); no reload verdict surface exists |
| Advisory boundary labelled | no | no | no | No enforced/advisory concept exists in the dashboard or protocol |
| Seeded 365-day audit and bundle | no | no | no | No audit action exists in `action-catalog.ts`; `authorized-probe.ts` is explicitly "proposal only" scaffolding (`authorized-probe.ts:1`) with no dashboard wiring |
| Evidence viewer with gaps marked | partial | partial | partial | A run can be verified one at a time for manifest, archive and state hash (`RunDetail.tsx:188-200`, `validity-summary.ts`); there is no per-boundary evidence list or gap marker |
| Empty state and export | no | no | no | No audit component exists, so neither the empty state nor an export control exists |
| Caller chain or "no caller found" | no | no | no | No surface lists the callers of a check |
| Rejection stays in the journal | partial | no | no | The decision trace shows rejected calls with codes (`decision-trace-panel.tsx:282-285`); the journal is per-browser localStorage (`language.ts:76-153`) and rows are not linked to a record |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- There is no Mutation Gate card: `integrity-desk.tsx` has no boundary rows, verdict icons, check counts or enforced/advisory footer.
- There is no boundary drawer: no check description, last-run day, guarded fields, caller chain or evidence link.
- The hub throws instead of publishing a verdict. `assertStateInvariants` returns `void` (`invariants.ts:121`), so nothing can report a per-boundary pass, count or skip.
- A tool-commit rejection surfaces as a code plus a message; there is no offending field, attempted value, kept value or boundary id.
- The Night check is invisible: it happens inside `endPhase` (`facade.ts:330-340`) and leaves no player-readable record.
- The reload check is invisible: `restoreRun` validates (`facade.ts:278`) but a corrupt save surfaces only as a generic error, not as a named failing field with a read-only farm.
- No UI separates enforced from advisory, and no advisory concept exists in the protocol.
- There is no seeded-audit entry point, no export and no empty state.
- `TurnContext` has no integrity projection (`protocol.ts:931-962`), and `records.ts:17-30` deliberately skips `ledger`, `events` and `evidence`, so the desk cannot inspect evidence rows.
- The per-run verify view answers "is this run's manifest/archive intact", not "did each mutation boundary block" - a different question with a similar green badge.
- The journal is per-browser localStorage (`language.ts:81`, `:149`), so a rejection disappears on another device or after storage is cleared; it is not part of the run's persisted evidence.

## Proposed UX

- **Mutation Gate card** at the top of the Integrity desk: three rows - Tool commit, Night tick, Reload - each with a shape-and-icon verdict (blocking / advisory / not checked), a plain check name and a right-aligned check count. A footer says "2 boundaries block changes · 1 advisory - does not block" in words.
- **Boundary drawer** opened by Enter or click: a one-line explanation ("Orders are checked before they are applied"), the state areas it guards, the live caller, the last run day and a link to the evidence row. Internal ids sit one layer down behind a disclosure.
- **Probe flow**: a labelled "Probe (test only)" button opens the ordinary action dialog prefilled with an invalid order - a negative seed quantity, for example - under a banner: "This order will be rejected at Tool commit. Nothing will change." The confirm button says "Try the probe", not "Do it".
- **Rejection detail**: boundary, code, field, value attempted, value kept, and "nothing was charged or changed", with the unchanged cash and inventory beside it. The same card is reachable from the journal line.
- **Evidence viewer**: a chronological table of boundary checks with day, boundary, verdict, and a "not checked" row for any gap, filterable by all, rejections and gaps.
- **Audit action**: "Run a seeded audit" with seed and length inputs; on completion it stamps "365 days · 3 boundaries · 4,380 checks · 0 gaps" and offers Export.
- **Reload row**: names the snapshot it validated and opens the farm read-only when validation failed.
- **Advisory treatment**: a distinct amber outline and the sentence "Advisory - logs only, does not block", with a "File a finding" action that writes a journal entry.
- **Caller chain**: each drawer lists the live callers as plain links ("Order submission", "Day close", "Open farm") or says "No caller found - not a pass" in a warning row.
- **Export**: a readable report with one section per boundary and a final "no silent pass" line; JSON behind a disclosure, never the default.
- **Empty state**: "No audit yet. Start a seeded season to check every boundary." with the start button.

## Data and server needs

- A structured invariant result instead of a throw: a `BoundaryVerdictView` in `protocol.ts` with `boundary`, `enforced`, `checks`, `lastRunDay`, `lastRejection` (code, field, attempted, kept, message) and `callers`.
- Project it into `TurnContext` as an `integrity` block, or under `desks`, so all three modes read one source; no such field exists today (`protocol.ts:931-962`).
- The invariant hub stays authoritative (`invariants.ts:121`); the UI displays its verdicts and never re-derives them.
- Publish a caller chain per boundary, or an explicit "no caller found" - the prompt treats an unproven caller as a finding.
- An audit job or route that returns per-boundary counts and rejections; `RunReportView` (`protocol.ts:262-268`) has no state-checks section.
- Rejections must survive into `InboxEntryView.details` (`protocol.ts:1179+`) or a dedicated results list, not only the client journal.
- `redactSeeds` (`observation.ts:72-90`) must keep the verdict payload intact; none of these fields are RNG seeds.
- If the engine cannot attribute a check to a boundary, carry `null` rather than a guessed boundary so the drawer can say "unavailable".

## Accessibility

- The boundary table is a real table: arrow keys move rows, Enter opens the drawer, Escape restores focus to the row.
- Verdicts are icon + word + shape; "advisory" has its own shape and the words "does not block", so colour is never the only channel.
- Boundary ids and codes use tabular figures, grouped characters and a copy button; the plain check name comes first and the internal id is one layer down.
- The probe dialog is focus-trapped (`action-dialog.tsx`, `useFocusTrap`) and restores focus to the Probe button on close.
- Reduced motion: verdict changes swap instantly with no pulse; sound is opt-in and never carries the only signal.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm changes when they act, at Night, and when a save loads.
- **Likely misconception:** a green Integrity desk means every boundary is enforced. The enforced/advisory footer must contradict that in words, not colour.
- **First success:** probing one invalid order and seeing it refused with the balance unchanged.
- **Teaching order:** see the three boundaries → open one → cause one rejection → compare a clean order → run the audit.
- **Safe practice:** probes are labelled test actions on a practice snapshot (`PlayScreen.tsx:136`, `:400-403`); they never touch the live farm, and the copy says so before and after.

## Usability risks

- **A logged notice is read as a block** - prevention: advisory rows are amber and say "does not block", never green; recovery: open the row and file the finding.
- **A rejection looks like a crash** - prevention: the message names the boundary, field and next action, with the unchanged balance beside it; recovery: edit and resubmit.
- **A reload silently trusts a stale save** - prevention: the reload row runs before play resumes and names the snapshot; recovery: open read-only and restore the previous snapshot.
- **Trust risk: a check with no live caller is shown as passing** - prevention: the drawer shows the caller chain or "no caller found"; recovery: mark it a finding, not a pass.

## Emotional experience and pacing

- **Before:** healthy skepticism - the player expects at least one door to be unlocked.
- **During:** methodical attention as boundaries are opened and verdicts compared.
- **After:** relief when every boundary blocks, and a clean, specific concern when one does not.
- **Peak and ending:** the peak is the first real rejection the player causes; the ending is an exported bundle they would sign. Remove the vague unease of a green badge that proves nothing.

## Juice and feedback moments

- **Boundary verdict settles** (level 1): the row swaps to its new icon and count with a 150 ms highlight at most; reduced motion: instant swap; sound: none.
- **Invalid probe rejected** (level 2): a calm amber card holds the code and both values; reduced motion: static card; sound: one low note, opt-in.
- **Seeded audit completes clean** (level 3): the Gate card closes with a stamped check count and the export button; reduced motion: static stamp; sound: quiet completion, opt-in.

## Open questions

- Should a student ever see boundary ids, or only the operator view?
- How many checks can a row show before the count stops being meaningful?
- Is an advisory boundary ever acceptable for a rated run, or should it always be a finding?
- Does a probe belong on the Integrity desk, or inside the action it tests?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every mutation boundary is listed with an enforced or advisory verdict in words.
- [ ] An invalid probe is rejected with the field named and the balances unchanged.
- [ ] A boundary with no live caller is shown as a finding, never as a pass.
- [ ] The seeded audit bundle marks any boundary that was not checked.

## Core dependencies (out of scope)

- The invariant hub and its domain validators are engine authority (`invariants.ts`); the UI shows their verdicts and never re-derives them.
- Canonical envelope construction and persisted-read validation belong to the engine (`persisted-json.ts`, `run-store.ts:858`); the desk can only display what they report.
- If the engine does not publish a boundary's caller or check count, the drawer shows an honest unavailable state instead of an estimate.
- A server-side audit job and its evidence export need engine/runner support before the UI can offer them.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - There is no Mutation Gate card: `integrity-desk.tsx` has no boundary rows, verdict icons, check counts or enforced/advisory footer.
  - There is no boundary drawer: no check description, last-run day, guarded fields, caller chain or evidence link. - likely addressed - verify (evidence drawer)
  - The hub throws instead of publishing a verdict. `assertStateInvariants` returns `void` (`invariants.ts:121`), so nothing can report a per-boundary pass, count or skip.
  - A tool-commit rejection surfaces as a code plus a message; there is no offending field, attempted value, kept value or boundary id.
  - The Night check is invisible: it happens inside `endPhase` (`facade.ts:330-340`) and leaves no player-readable record.
  - The reload check is invisible: `restoreRun` validates (`facade.ts:278`) but a corrupt save surfaces only as a generic error, not as a named failing field with a read-only farm.
  - No UI separates enforced from advisory, and no advisory concept exists in the protocol.
  - There is no seeded-audit entry point, no export and no empty state.
  - `TurnContext` has no integrity projection (`protocol.ts:931-962`), and `records.ts:17-30` deliberately skips `ledger`, `events` and `evidence`, so the desk cannot inspect evidence rows.
  - The per-run verify view answers "is this run's manifest/archive intact", not "did each mutation boundary block" - a different question with a similar green badge.
  - The journal is per-browser localStorage (`language.ts:81`, `:149`), so a rejection disappears on another device or after storage is cleared; it is not part of the run's persisted evidence.
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: the Integrity desk now has a Boundaries tab with a Mutation Gate card that says 'not published' per row (`integrity-desk.tsx:285-330,1218`); the card is static, with no per-boundary drawer or caller chain.
