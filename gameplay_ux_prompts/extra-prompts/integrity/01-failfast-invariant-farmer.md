# Fail-fast invariant farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/01-failfast-invariant-farmer.md`. Focus: the Guided Farm / evidence-view experience of seeing every mutation boundary pass through one fail-fast gate.

## Player fantasy

You are the operator standing at the only door into the farm's state. Every order you place, every Night settlement, every reload passes your gate, and nothing gets through unchecked. You want to feel that the farm cannot quietly drift into an impossible state - and that when something is refused, you can see exactly why.

## Goals

- **See the boundary map:** every mutation boundary - tool commit, Night tick, persisted reload - listed with the check it runs and its last verdict.
- **Watch a rejection happen:** an invalid order is stopped before it changes anything, with a plain reason and the field that failed.
- **Trust the Night:** the batched settlement is checked after its mutations, not before.
- **Trust a reload:** a saved farm is validated before you can act on it.
- **Spot an advisory gate:** if a boundary only logs and does not block, the desk says so in the same words a finding would use.
- **Leave evidence:** a seeded 365-day audit produces a readable bundle showing each boundary checked, each rejection recorded, and no silent pass.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Mutation Gate card, the boundary drawer, and the run report's state-checks section.
- **Manual:** the integrity tool group - a boundary list and a read-only verdict form - brief.
- **AI cockpit:** the job view's rejected-call rows with boundary id, code and state delta - brief.

## Core loop

1. **Notice** the Mutation Gate card: three boundary rows (Tool commit, Night tick, Reload), each with a green, amber or red verdict and a count of checks.
2. **Choose** a boundary and open its drawer: what it checks, when it last ran, and what would make it refuse.
3. **Confirm** a labelled test probe - for example, submit an order with a negative quantity - after the dialog shows it will be rejected and nothing will be committed.
4. **See** the rejection land in the journal with the boundary id, the offending field and the unchanged balance beside it.
5. **Plan** next: re-run the clean order, or export the evidence bundle and file a finding if the gate stayed silent.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the Mutation Gate | Integrity desk > Mutation Gate | - | Boundary rows with verdicts and check counts |
| Inspect a boundary | Gate > boundary row | Boundary | Drawer: check name, last run, live callers, evidence |
| Replay a boundary check | Drawer > Replay | Committed snapshot | Re-runs the check and shows the same verdict |
| Probe with an invalid order | Drawer > Probe (labelled test) | One invalid field | Rejection with code and no state change |
| Reload a saved farm | Gate > Reload check | Snapshot | Validates before the farm becomes playable |
| Run a seeded audit | Integrity desk > New audit | Seed, length | 365-day evidence bundle |
| Export the bundle | Gate > Export | - | Readable report of boundaries, checks and rejections |
| Choose a boundary | Mutation Gate card | Boundary | Picker of the three boundaries by plain name, never a raw boundary id |
| Set the audit seed and length | New audit dialog | Seed, days | Bounded whole-number seed and a day count defaulting to 365 with a maximum; the dialog states the span before starting |

## Screens and panels

- **Mutation Gate card:** one row per boundary - name, verdict, checks run, last rejection - and a footer that separates *enforced* from *advisory*.
- **Boundary drawer:** the check in plain language, the fields it guards, the live caller that invokes it, and a link to the evidence row.
- **Rejection detail:** the code, the field, the value attempted, the value kept, and the next valid action.
- **Evidence viewer:** a chronological list of boundary checks with counts, plus any gap marked "not checked".
- **Empty state:** "No audit yet. Start a seeded season to check every boundary." with the start button.

## Feedback and consequences

- **Before commitment:** the probe dialog states "This order will be rejected at Tool commit. Nothing will change." and names the field.
- **After commitment:** the journal shows the rejection, the boundary, and a before/after line for every touched balance - the after values identical to before.
- **Warnings:** a boundary that only logs is amber and labelled "advisory - does not block", never green.
- **Never hide:** a boundary that was skipped, a check with no live caller, or a rejection that was swallowed.
- **Deal visible before commitment:** the probe dialog names the boundary, the field and the rule and states "nothing will change" before the probe runs; the audit dialog shows its seed and length before starting.
- **In-dialog receipt:** after a probe, the drawer keeps a receipt with the code, the field, the attempted value, the kept value and the unchanged balance; after an audit, a stamped count of boundaries checked with any "not checked" gap - until dismissed.

## Progression and unlocks

- **New player:** a single "Your farm is checked before every change" badge on the desk.
- **Mid game:** the three boundary rows and their drawers.
- **Later:** labelled probes and the seeded audit bundle, once the player has seen one clean season.

## Failure and recovery

- "Order refused at Tool commit: quantity must be a whole number above zero." -> edit the quantity; nothing was charged.
- "Night settlement was checked after posting, not before." -> that is a finding; keep the season and open the evidence row.
- "This saved farm did not pass the reload check." -> the farm opens read-only with the failing field named; restore an earlier snapshot.
- Every rejection stays in the journal until the player dismisses it, and the farm state is unchanged.

## Workers and automation

None directly. The audit is an operator task; a scheduled job may re-run the evidence bundle, but it can never accept a mutation on the player's behalf.

## Accessibility and comfort

- The boundary table is a real table: arrow keys move rows, Enter opens the drawer, Escape returns focus to the row.
- Verdicts are icon + word + shape, never colour alone; "advisory" has its own shape.
- Codes and ids use tabular figures with a copy button and grouped characters; long hashes wrap at separators.
- Reduced motion: verdict changes swap instantly with no pulse; sound is opt-in and never carries the only signal.
- Plain-language check names come first, with the internal id one layer down.
- 360 px: the boundary table becomes stacked rows led by the verdict, with no horizontal overflow; the Replay and Probe buttons are 44 px targets.
- Axe reports no serious/critical violations, and the verdict's accessible name includes the word (enforced or advisory) and the check count, matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm changes when they act, at Night, and when a save loads.
- **Likely misconception:** a green desk means every boundary is enforced. The card separates *enforced* from *advisory* in words.
- **First success:** probing one invalid order and seeing it refused with an unchanged balance.
- **Teaching order:** see the three boundaries -> open one -> cause one rejection -> compare a clean order -> run the audit.
- **Safe practice:** probes are labelled test actions on a practice snapshot; they never touch the live farm.

## Usability risks

- **A logged notice is read as a block** - prevention: advisory rows are amber and say "does not block"; recovery: open the row and file the finding.
- **A rejection looks like a crash** - prevention: the message names the boundary, field and next action; recovery: edit and resubmit.
- **A reload silently trusts a stale save** - prevention: the reload check runs before play resumes and names the snapshot; recovery: restore the previous snapshot.
- **Trust risk:** a check with no live caller is shown as passing - prevention: the drawer shows the caller chain or "no caller found"; recovery: mark it a finding, not a pass.
- **A disabled Replay with an invisible reason** - prevention: with no committed snapshot, Replay says "no snapshot to replay" on its face; recovery: commit one first.
- **An estimate dressed as settled: the check count is read as a pass count** - prevention: it is labelled "checks run", never "checks passed"; recovery: the evidence row lists each check.
- **Mobile overflow in the evidence viewer** - prevention: long hashes wrap at separators at 360 px.

## Emotional experience and pacing

- **Before:** healthy skepticism - you expect at least one door to be unlocked.
- **During:** methodical attention as you open boundaries and compare verdicts.
- **After:** relief when every boundary blocks, and a clean, specific concern when one does not.
- **Peak and ending:** the peak is the first real rejection you cause; the ending is an exported bundle you would sign.

## Juice and feedback moments

- **Boundary verdict settles** (level 1): the row swaps to its new icon and count; reduced motion: instant swap; sound: none.
- **Invalid probe rejected** (level 2): a calm amber card holds the code and both values; reduced motion: static card; sound: one low note, opt-in.
- **Seeded audit completes clean** (level 3): the Gate card closes with a stamped count of checks; reduced motion: static stamp; sound: quiet completion, opt-in.

## Open questions

- Should a student ever see the boundary ids, or only the operator?
- How many checks can a row show before the count stops being meaningful?
- Is an advisory boundary ever acceptable for a rated run?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every mutation boundary is listed with an enforced or advisory verdict.
- [ ] An invalid probe is rejected with the field named and the balances unchanged.
- [ ] A boundary with no live caller is shown as a finding, never as a pass.
- [ ] The seeded audit bundle marks any boundary that was not checked.
- [ ] No raw boundary id, tool name or JSON appears on the Gate card; the plain check name comes first and the id is one layer down.
- [ ] Every boundary row states enforced or advisory in words, and an advisory row is never green.
- [ ] The probe dialog names the boundary, field and rule before running, and the rejection keeps the before/after balances identical.
- [ ] The Gate card and evidence viewer work at 360 px without horizontal overflow.
- [ ] A test names the fail-fast rule: an invalid mutation is refused with the field named and no state delta.

## Core dependencies (out of scope)

- The invariant hub and its domain validators are engine authority; the UI shows their verdicts and never re-derives them.
- Canonical envelope construction and persisted-read validation belong to the engine; the desk can only display what they report.
- If the engine does not publish a boundary's caller or check count, the drawer shows an honest unavailable state instead of an estimate.
