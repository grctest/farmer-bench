# Disaster double recovery - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/38-disaster-double-recovery-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Disaster desk already renders the shared recovery ceiling, the posted total, engine-computed remaining room, aid pools with acre caps and document lists, and an advisory response recap that refuses to invent a letter grade; but it is a read-only board with no damage receipt stamped "applied once", no aid application carrying its own notice, documents and acres, no recovery receipt, and no held finding when a second recovery posts.

## What the prompt asks for

- Hail, frost and heat damage applies once to yield and quality, not once per claim.
- The sum of indemnity and aid stays within the documented loss bound, with the remaining room shown.
- Disaster aid has its own notice, documents and acre cap, separate from the insurance claim.
- Event loss is bounded by the campaign parameters.
- The response score is advisory: no cash and no erasing of an unmitigated loss.
- Each recovery attempt is recorded as held or not-held.
- Guided surfaces: Disaster desk, damage receipt, recovery ledger, aid application, insurance claim, response recap.
- The acre field defaults to affected acres, is bounded to the program cap, counts whole acres, and shows "(cap N acres)"; notice and documents are required, the rest collapses under "More options".
- The claim and aid are separate forms with separate pickers - the event picker is shared, the policy picker appears only on the claim, the program picker only on the aid.
- Response actions are a bounded multi-select with crew-hours per choice; the response score is a read-only grade, never an editable number.
- Before commitment: the remaining room, what aid would add, and what the response score does not do. After: each recovery line posts once and the ledger shows the total against the ceiling.
- Warnings: "This event's loss bound is nearly recovered"; "Disaster aid needs its own notice".
- Never hide a ceiling reduction, an aid refusal, or a response score that appears to mint cash - the last is a finding.
- The ledger footer reads "insurance $X + aid $Y = $Z of $B bound · $R room left" before any button, with each figure labelled as an estimate until settled.
- Each recovery action ends on a receipt - source, amount posted or reduced, new remaining room, "Back to ledger" - so a refusal reads as a decision, not a closed dialog.
- Accessibility: damage as percent plus bar; ceiling as text plus line; grade as letter plus words; reduced motion; "indemnity" explained; keyboard path; 360 px.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Event card with type, days active, magnitude, crops and animals affected | partial | partial | no | `disaster-desk.tsx:67-155`; `disaster-recovery-view.ts:43-66` carries `affectedSystems` and compound factor, not named crops/animals or magnitude |
| Damage receipt, one line per factor, stamped "applied once" | no | no | no | `disaster-recovery-view.ts` has no damage lines; `weather-compound-disasters.ts:44-150` defines the factors but no receipt is projected |
| Recovery ledger: sources, ceiling line, remaining room | partial | partial | no | `disaster-desk.tsx:20-64`; engine-computed room `disaster-recovery-view.ts:30-38`; one native `progress` at `47-52`, no stacked segments or legend |
| Aid application with its own notice, documents and acre cap | partial | partial | no | Cap and docs listed `disaster-desk.tsx:262-284`; `file_disaster_aid_documents` exists `registry/disaster-aid.ts:129,201` but has no Guided catalog entry; no aid form |
| Separate insurance claim and aid forms with a shared event picker | partial | partial | no | `insurance-claim-wizard.tsx:115-198` has policy, cause, acres, note - no event picker; no aid form |
| Response actions as a bounded multi-select with crew-hours per choice | partial | partial | no | `action-catalog.ts:1527-1534`; incident targets `1644-1656`; crew cost only after the fact in the recap `disaster-desk.tsx:204-208` |
| Response score advisory with no cash line | yes | yes | no | `disaster-desk.tsx:158-223`; the view asserts `advisory: true` and `gradePublished: false` `disaster-recovery-view.ts:83-90` |
| In-dialog receipt for each recovery action | no | no | no | The desk renders no buttons; `enablingTool` is plain text `disaster-desk.tsx:239,279` |
| Compounding recovery flagged as a finding | no | no | no | No held row exists; the ledger would simply sum sources `disaster-desk.tsx:53-61` |
| Empty state | yes | n/a | no | "No open disasters. The event board shows what is active." `disaster-desk.tsx:244-247` |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- The desk is read-only: `DisasterDesk` (`disaster-desk.tsx:226-317`) takes no `actions` and renders no `onOpenAction`. Tool names appear as raw strings (`next read: {view.enablingTool}` at `239`, `via {aid.enablingTool}` at `279`), which the UI standards forbid on a player surface.
- No damage receipt: the event card says only `Affects {event.affectedSystems}` (`87-89`). There is no per-factor yield/quality line and no "applied once" stamp, so the double-recovery story cannot start from the UI.
- No aid form: `program-application-wizard.tsx` is a program/certification wizard (`ACTION = /program|certif|applic|enroll|verify|audit/`, line 12) with no notice or document checklist. The aid documents appear only as static filed/missing rows (`disaster-desk.tsx:116-136`).
- Acre handling is loose: `maxAcres` is taken from the first aid kind (`disaster-desk.tsx:227`) and compared with `event.acres` (`95-97`), so with several aid kinds the cap shown may belong to a different program than the filing. There is no acre input that defaults to the affected acres and is bounded.
- The ceiling-reached state is a `destructive` badge (`30-34`), which reads as failure; reaching the documented bound is a completion, not an error.
- The required footer ("insurance $X + aid $Y = $Z of $B bound · $R room left") cannot exist yet because there is no commit button; the ledger shows only posted and remaining.
- Response recap prints incident ids in mono (`186`) and raw action names (`210-211`), and says the letter grade is not published (`174-177`). That honesty is right, but the prompt's "letter plus words" cannot be satisfied and the engine publishes only a 0-100 score.
- No recovery receipt and no held row: a second posting for the same event has no place to be held, so a compounding recovery would look like ordinary extra money.

## Proposed UX

- **Disaster desk** (Office tab, already wired at `office-dialog.tsx:223-226`): event cards first, then the recovery ledger, then aid, then response. One column at a time; no wall of cards.
- **Event card:** severity chip in words (`High`), `Day 143-150 · 3 days left`, named affected crops and animals as chips, and a `Damage receipt` block: one row per factor (`Hail -18% yield · quality -1 grade`) with a single stamp `applied once` and the shared note `one loss - every claim reads this receipt`.
- **Recovery ledger:** a stacked horizontal bar with source segments (insurance, aid), a labelled ceiling line, `$12,000 of $30,000 bound` and `$18,000 room left` as text. Each segment is focusable and reads `Insurance $12,000 posted`; a legend lists source, posted amount and `posted once`.
- **Aid card:** `Apply for aid` opens the shared dialog with the event fixed, a notice checkbox, the document checklist with filed/missing icons, acres defaulted to the affected acres, and `(cap 320 ac)` beside the field. More options collapse. The primary button is never disabled without the footer naming the missing item (`2 documents still needed: notice, acre cap form`) and linking each.
- **Claim card:** `File crop claim` opens the same shell with the policy picker only; the event stays fixed. Neither form inherits the other's inputs.
- **Response card:** actions as a bounded multi-select with `sandbags · 6 crew-hours · $900` per choice, a running total, and a footer `Grade is advisory - no payment and no loss removed`.
- **Receipt stage:** after any recovery action, a panel with the source, `$4,000 posted` or `Aid reduced to $1,200`, the new `$18,000 room left`, and `Back to ledger`.
- **Finding row:** if a second recovery posts for the same event, hold the row with `This event was already recovered - report it` until acknowledged; never style it as a reward.
- **Empty state:** keep the existing copy, with a link to the event board.
- **Flow:** event card -> damage receipt -> ledger -> aid or claim -> receipt -> ledger updates once.

## Data and server needs

- Project a damage receipt per event from the engine: factor, `yieldPct`, `qualityDelta`, `appliedOnce`, and the claim ids that read it. The engine owns the damage; the UI only displays it.
- Add an aid-application preview payload: event, program kind, `maxAcres`, required documents with filed state, `affectedAcres`, estimated aid and remaining room, with an `estimate` marker and `Estimate unavailable` fallback.
- Keep the event picker shared but carry `eventId` into both forms; the claim gets `policyId`, the aid gets `programKind`, never both.
- Extend `DisasterRecoverySourceView` (`disaster-recovery-view.ts:29-34`) with `postedOnce` and a `duplicate` flag, and project a held finding row.
- Publish per-action response cost and crew-hours (not just incident totals) so the multi-select can show them before commitment.
- The `unpublished` list (`disaster-recovery-view.ts:96-101`) already exists; use it for a missing ceiling or remaining-room figure so the ledger says `Unavailable` in words, never `$0`.
- Keep `redactSeeds` (`sessions/observation.ts:220-229`); recovery amounts and caps are player-visible.

## Accessibility

- The ceiling is text plus a line plus the native `progress` (`disaster-desk.tsx:47-52`); add `aria-valuetext` with the posted and ceiling amounts so the ratio is not the only reading.
- Ledger segments are focusable in source order and read their amount as text; the legend repeats it, so colour is never the only carrier.
- The damage receipt is a table with factor rows, a percent plus bar for yield, and a grade word for quality; money always carries currency.
- Response grade reads `Score 78/100 - advisory` (or `Grade B - advisory` if the engine ever publishes a letter), never a bare number.
- Reduced motion: the stacked bar settles without sliding; the stamp appears without a stamp animation.
- Keyboard path: event card -> ledger segments -> aid card -> dialog; Escape closes the application with a discard guard and returns focus to the aid card.
- At 360 px the ledger stacks the bar above its legend, the checklist collapses to rows, the ceiling line stays visible, and checklist targets are 44 px.

## Player mental model and learnability

- **Prerequisites:** insurance and aid are different programs, and a response is what you do during the event.
- **Likely misconception:** every source pays the full loss, and a good response score pays more. The ledger ceiling and the advisory recap correct both.
- **First success:** seeing the same damage line on every claim and the remaining room shrink exactly once.
- **Teaching order:** damage receipt -> insurance -> aid documents -> ceiling -> response.
- **Safe practice:** Practice mode with a replayable simulated storm; every recovery action is previewed and the receipt is reversible before the night settles.

## Usability risks

- **The damage looks applied per claim** - prevention: one shared receipt stamped `applied once` and referenced by every claim; recovery: the event card shows the single loss.
- **The ceiling is invisible** - prevention: the ledger always shows the ceiling line and remaining room; recovery: the aid decision explains any reduction.
- **The aid button is disabled with no visible cause** - prevention: the footer names the missing documents and links each; recovery: the checklist keeps entered values while the missing item is added.
- **The response score is read as cash** - prevention: `advisory - no payment` in the same row as the score and no cash line; recovery: the recap explains what the score does not do.
- **An unpublished ceiling reads as zero room** - prevention: `Remaining room: unavailable` as words, never `$0`; recovery: the ledger links to the bound reference.
- **Trust risk - a second recovery posts silently** - prevention: the ledger is the single source and marks `posted once`; recovery: the duplicate is held as a finding with its event key.

## Emotional experience and pacing

- **Before:** urgency and opportunism - a storm is both a threat and a chance.
- **During:** the scramble, then the sobering arithmetic of the ceiling.
- **After:** acceptance and a clearer sense of what insurance is for.
- **Peak and ending:** the peak is the ledger meeting the ceiling exactly once; the ending is a response grade that stands on its own. Remove the feeling of profiting from disaster.

## Juice and feedback moments

- **Damage applied once** (level 2): one receipt line per factor settles and a single stamp appears; reduced motion: static stamp; sound: none.
- **Ceiling reached** (level 2): the ledger bar meets the line and the remaining room reads `$0 - bound reached`; reduced motion: final numbers; sound: one low note, opt-in.
- **Compounding recovery** (level 3, a finding): the extra line is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- How much of the aid paperwork should a student see before the desk becomes a form-filling exercise?
- Should the response score ever affect anything beyond the recap - reputation, crew morale, next-season readiness?
- Is a compound event best taught as one event with several factors or two events sharing a receipt?
- When aid is refused because the ceiling is reached, should the player still be able to file for the record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Damage factors apply once, and the receipt is shared by every claim.
- [ ] Combined recovery never exceeds the documented loss bound.
- [ ] Disaster aid requires its own notice, documents and acre cap.
- [ ] Event loss is bounded by the campaign parameters.
- [ ] A response score mints no cash and erases no loss.
- [ ] A compounding recovery is flagged as a finding.
- [ ] No raw tool name, JSON or event/program id appears on the aid, insurance or response surfaces; the event is named by type and day.
- [ ] The acre field is whole-number, bounded by the program cap, defaulted to the affected acres and unit-labelled `(acres)`; a missing ceiling or remaining-room figure reads `unavailable`, never 0.
- [ ] The ledger shows each recovery source, the total against the ceiling and the remaining room before any commitment, with estimates labelled.
- [ ] Every recovery action ends in an in-dialog receipt stating the source, amount posted or reduced, and the new remaining room.
- [ ] The claim, aid and response forms share one shell; Escape closes with a discard guard and returns focus to the invoking card.
- [ ] At 360 px the ledger and aid checklist do not overflow horizontally, and an axe scan of the ledger and aid form reports no serious or critical violations.
- [ ] A test names the behaviour: stacking insurance and aid past the documented bound reduces aid and the ledger shows the ceiling.

## Core dependencies (out of scope)

- Loss factors and event loss bounds are engine authority; the UI displays them.
- Aid eligibility and insurance readiness are separate engine gates; the UI shows each checklist.
- Response scoring is engine authority and advisory (`emergency-response.ts`); the UI never converts it to cash.
- Ledger posting is settlement; the UI never computes the recovery.
- If the engine does not publish a remaining-room figure, the ledger shows `Unavailable` rather than an estimate.
