# Fail-fast invariant farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/01-failfast-invariant-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Integrity desk already lists the three mutation boundaries, refuses to borrow a pass colour when the engine publishes no verdict, separates advisory chains from settlement, and derives probe families from the journal witness; but there is no boundary drawer, no live caller chain, no labelled probe, no per-boundary verdict or check count, and no seeded audit bundle, so the gate can only be inspected indirectly.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/integrity/01-failfast-invariant-farmer.e2e.ts` · 11 expected · 1 unexpected · 0 flaky · 200 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every mutation boundary is listed with an enforced or advisory verdict | gap holds | gap: all three boundaries are listed but each says "not published" - no enforced or advisory verdict is attached to any boundary row; F-06 adds that dawn/morning/afternoon ticks can mutate without the full hub and the summary tier is env-gated off [assertion: Error: expect(locator).toBeVisible() failed] |
| An invalid probe is rejected with the field named and the balances unchanged | gap holds | gap: no labelled probe can be submitted - there is no dry-run endpoint for an intentionally invalid order - so no rejection with a named field is shown [assertion: Error: expect(locator).toBeVisible() failed] |
| A boundary with no live caller is shown as a finding, never as a pass | gap holds | gap: a boundary without a published caller is shown as "not published", but there is no caller chain and no "no caller found" finding marker - F-07 records that the canonical envelope codec has no production caller at all [assertion: Error: expect(locator).toBeVisible() failed] |
| The seeded audit bundle marks any boundary that was not checked | gap holds | gap: no seeded audit can be started or read from the desk, so no bundle exists to mark an unchecked boundary [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw boundary id, tool name or JSON appears on the Gate card; the plain check name… | gap holds | gap: the plain boundary names are shown, but no boundary drawer exists where the technical id could live one layer down [assertion: Error: expect(locator).toBeVisible() failed] |
| Every boundary row states enforced or advisory in words, and an advisory row is never… | gap holds | gap: no boundary row carries an enforced/advisory word or a verdict shape - each row only says "Not published" [assertion: Error: expect(locator).toBeVisible() failed] |
| The probe dialog names the boundary, field and rule before running, and the rejection… | gap holds | gap: no probe dialog exists to name the boundary, field and rule before running [assertion: Error: expect(locator).toBeVisible() failed] |
| The Gate card and evidence viewer work at 360 px without horizontal overflow | gap holds | gap: the Boundary verdicts card fits at 360 px, but no evidence viewer exists to measure [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the fail-fast rule: an invalid mutation is refused with the field named… | UNEXPECTED FAIL | Error: POST /sessions/d5fba2f0-e3ff-4ff8-b674-49d5f8009287/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_de35f345-776b-4dcf-8da1-eac031f03aaf","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"plant_crop","message":"Unknown tool"}]}} · expect(received).toBe(expected) // Object.is equa… (artifact: ux_playwright/.campaign/artifacts/chunk-031/extra-prompts-integrity-01-e8cbf-d-named-and-no-state-delta-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-031/extra-prompts-integrity-01-e8cbf-d-named-and-no-state-delta-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A test names the fail-fast rule: an invalid mutation is refused with the field named…` fails before its gap marker: Error: POST /sessions/d5fba2f0-e3ff-4ff8-b674-49d5f8009287/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_de35f345-776b-4dcf-8da1-eac031f03aaf","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"plant_crop","message":"Unknown tool"}]}} · expect(received).toBe(expected) // Object.is equa….



### Notes

- `A test names the fail-fast rule: an invalid mutation is refused with the field named and no state delta.` throws before it can inspect the refusal: the turn endpoint answers HTTP 400 `TURN_INVALID` with `{"index":0,"name":"plant_crop","message":"Unknown tool"}`, so `apiData`'s `expect(response.ok()).toBe(true)` fails at `support/flows.ts:102` (called from `submitTurn`, `flows.ts:213`) instead of returning an envelope whose `ok` the test could assert is `false`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A boundary map: tool commit, Night tick and persisted reload, each with the check it runs and its last verdict.
- A rejection watched in the act: an invalid order stopped before it changes anything, with a plain reason and the failing field.
- Trust that the Night settlement is checked after its mutations, not before.
- Trust that a saved farm is validated before the player can act on it.
- An advisory boundary stated in the same words a finding would use, never green.
- Evidence: a seeded 365-day audit that produces a readable bundle with every boundary checked and every rejection recorded.
- A boundary drawer: what it checks, when it last ran, what would make it refuse, live callers.
- A labelled test probe with a preview ("this order will be rejected at Tool commit; nothing will change").
- A rejection detail with code, field, attempted value, kept value and the next valid action, plus identical before/after balances.
- An audit seed and length dialog with a stated span before starting.
- An empty state that offers the audit, verdicts as icon plus word plus shape, and 360 px tables.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Boundary map with verdicts and check counts | partial | no | no | Three rows exist, every verdict reads "not published", with no count or last run (`integrity-desk.tsx:286-325`) |
| Boundary drawer: check, last run, callers, evidence | no | no | no | The rows are static text; no drawer exists (`integrity-desk.tsx:308-315`) |
| Watch a rejection with field and plain reason | partial | partial | partial | Rejections are explained by code (`language.ts:3-371,377-392`); the dialog highlights server errors (`action-dialog.tsx:520-536`); the trace shows code plus explanation (`decision-trace-panel.tsx:273-292`) |
| Night settlement checked after mutations | partial | partial | no | The hub runs after the tick's systems (`tick.ts:81,112-117`); no per-obligation verdict is published |
| Reload validated before play | partial | partial | partial | Persisted reads assert the hub (`run-manifest.ts:79-92`; `run-store.ts:1058-1068`); `RunDetail` shows a snapshot-level pass/reject (`RunDetail.tsx:766-788`) |
| Advisory boundary stated in words, never green | partial | no | no | The advisory ledger says no advisory slice is on the wire (`integrity-desk.tsx:947-1003`); chain cards are "link presence only" (`:1359`) |
| Seeded 365-day audit and readable bundle | no | no | no | No audit surface in the desk; `verify-run` exists only as a CLI command (`src/farmbench/cli/commands/verify-run.ts:28`) |
| Export the bundle | no | no | no | No export control in the desk |
| Boundary picker by plain name | partial | no | no | Three plain names in the card (`integrity-desk.tsx:287-300`); no picker |
| Labelled probe with a preview | no | no | no | The card says the invalid-order probe is unavailable (`integrity-desk.tsx:316-321`); the dry-run family is always not published (`integrity-plan.ts:567`) |
| Probe families from wire evidence | partial | no | no | Six families (`integrity-plan.ts:330-371`), classified only from journal witness (`:429-...`); status chips (`integrity-desk.tsx:841-943`) |
| Findings pinned, acknowledged and reported | yes | no | no | `FindingsCard` (`integrity-desk.tsx:1933-1943`); local records (`integrity-plan.ts:679-709`) |
| Rejection stays in the journal with before/after balances | partial | partial | partial | State hashes are in the witness (`integrity-plan.ts:399-427`); no balance table |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- The boundary map is prose, not a map. `BoundaryCard` hard-codes three rows whose verdicts are all "not published" (`integrity-desk.tsx:286-325`), with no last-run day, no check count, no caller and no link to evidence.
- No drawer and no probe. The card itself says the invalid-order probe is not available because no server-side dry run submits an intentionally invalid order without changing state (`integrity-desk.tsx:316-321`); `PROBE_FAMILIES`' dry-run is permanently `not-published` (`integrity-plan.ts:567`) and a finding records the gap (`:638-646`).
- Advisory versus enforced is not a per-boundary verdict. Chain cards are "link presence only; no solvency or settlement claim" (`integrity-desk.tsx:1359`) and the advisory ledger says the engine publishes no advisory slice (`:964-968`).
- No seeded audit and no export. The desk has no audit action; the only end-to-end verifier is the `verify-run` CLI command (`src/farmbench/cli/commands/verify-run.ts:28`).
- The reload verdict is only snapshot-level. `RunDetail` prints pass or the rejection message at the latest snapshot (`RunDetail.tsx:766-788`), with no boundary name, snapshot id or restore path.
- Rejections have no before/after balance line. The witness carries state hashes (`integrity-plan.ts:399-427`) and the trace carries code plus explanation (`decision-trace-panel.tsx:273-292`), but not the field, attempted value and kept value the prompt asks for.
- The breadth of the hub is invisible. `assertStateInvariants` is the single gate (`invariants.ts:120-140`) called on every tick (`tick.ts:112-117`), after aggregate effects (`effects.ts:115`), through the facade (`facade.ts:218,278`) and on persisted reads (`run-manifest.ts:79-92`; `run-store.ts:1058-1068`); the desk shows none of that map.
- Trust risk: a desk with no red could be read as every boundary enforced, while every boundary row is actually "not published".
- No surface distinguishes "checks run" from "checks passed"; there is no count of either anywhere.

## Proposed UX

- **Mutation Gate card**: three boundary rows (Tool commit, Night tick, Reload), each with an icon + word verdict (Enforced / Advisory / Not published), the last run day and phase, the check count when published, and the caller chain or "no caller found". A footer separates *Enforced* from *Advisory* in words, and a not-published row is never green.
- **Boundary drawer**: what the boundary checks in plain language, the fields it guards, the live callers that invoke it, the last rejection, and a link to its evidence row.
- **Rejection detail**: code, field, value attempted, value kept, next valid action, and a before/after line for every touched balance - the after values identical to before.
- **Reload card**: snapshot id and day, the verdict, and "open read-only" / "restore an earlier snapshot" actions when it fails.
- **Labelled probe**: shown only when a server dry run exists; until then, one honest "Probe unavailable" row with the reason and a link to the action-dialog preview that does exist.
- **Seeded audit**: a seed and a length (default 365, with a maximum), a progress line, a stamped count of boundaries checked, any gap marked "not checked", and an export-to-text bundle.
- **Empty state**: "No audit yet. Start a seeded season to check every boundary." with the start button.
- **Primary flow**: see the map -> open a boundary -> read the check -> cause a rejection -> compare a clean order -> run the audit -> export the bundle.

## Data and server needs

- The engine must publish per-boundary verdict rows (id, check name, ran-at tick/day, outcome, caller chain, check count, rejection detail) or the desk can only keep saying "not published"; the hub today only throws (`invariants.ts:120-140`).
- A read route for the current snapshot's invariant verdict with its snapshot id; `RunDetail` already reads `verify.stateInvariants` (`RunDetail.tsx:766-788`).
- A probe endpoint that runs an invalid order on an isolated copy and returns the rejection with field and kept values - the desk names its absence (`integrity-desk.tsx:316-321`).
- An audit route that runs a seeded season server-side and returns a bundle; `verify-run` already exercises the CLI path (`src/farmbench/cli/commands/verify-run.ts:28`).
- Boundary metadata (plain name, description, caller chain) needs a manifest; the UI currently hard-codes it (`integrity-desk.tsx:287-300`).

## Accessibility

- The boundary table is a real table: arrow keys move rows, Enter opens the drawer, Escape returns focus to the row.
- Verdicts are icon + word + shape, never colour alone; "advisory" has its own shape.
- Codes and ids use tabular figures with a copy button, and long hashes wrap at separators.
- Reduced motion: verdict changes swap instantly with no pulse; sound is opt-in and never the only signal.
- Plain check names come first, with the internal id one layer down.
- At 360 px the boundary table becomes stacked rows led by the verdict with no horizontal overflow, and Replay/Probe are 44 px targets.
- Axe-clean, and the verdict's accessible name includes enforced or advisory plus the check count.

## Player mental model and learnability

- **Prerequisites:** the farm changes when the player acts, at Night, and when a save loads.
- **Likely misconception:** a green desk means every boundary is enforced. The card separates *enforced* from *advisory* in words.
- **First success:** probing one invalid order and seeing it refused with an unchanged balance - currently impossible because the probe is unavailable.
- **Teaching order:** see the three boundaries -> open one -> cause one rejection -> compare a clean order -> run the audit.
- **Safe practice:** labelled test probes on a practice snapshot, never the live farm.

## Usability risks

- **A logged notice is read as a block** - prevention: advisory rows are amber and say "does not block"; recovery: open the row and file the finding.
- **A rejection looks like a crash** - prevention: the message names the boundary, field and next action; recovery: edit and resubmit.
- **A reload silently trusts a stale save** - prevention: the reload check runs before play resumes and names the snapshot; recovery: restore the previous snapshot.
- **Trust risk: a check with no live caller is shown as passing** - prevention: the drawer shows the caller chain or "no caller found"; recovery: mark it a finding, not a pass.
- **A disabled Replay has an invisible reason** - prevention: with no committed snapshot, Replay says "no snapshot to replay" on its face; recovery: commit one first.
- **An estimate dressed as settled: the check count is read as a pass count** - prevention: label it "checks run", never "checks passed"; recovery: the evidence row lists each check.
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

- The invariant hub and its domain validators are engine authority (`invariants.ts` and `invariants-*.ts`); the UI shows their verdicts and never re-derives them.
- Canonical envelope construction and persisted-read validation belong to the engine (`run-manifest.ts`, `run-store.ts`); the desk can only display what they report.
- Per-boundary verdict publication, the invalid-order probe and the seeded audit bundle need server/engine work; the UI can only render honest not-published states until they exist.
- If the engine does not publish a boundary's caller or check count, the drawer keeps an honest unavailable state instead of an estimate.
