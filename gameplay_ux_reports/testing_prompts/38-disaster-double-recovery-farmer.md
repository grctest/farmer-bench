# Disaster double recovery - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/38-disaster-double-recovery-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Disaster desk is unusually strong on honesty: it renders a recovery ledger with the shared ceiling, posted total and engine-computed remaining room, aid pools with their own acre caps and document lists, a notice deadline, and a response recap that refuses to invent a letter grade and states "no payment and no loss removed". But it is a read-only board — no buttons, no damage receipt stamped "applied once", no aid application carrying its own notice, documents and acres, no insurance-claim form in the same place, and no held row when a second recovery posts. It also leaks raw tool names as text (`next read: {view.enablingTool}`, `via {aid.enablingTool}`) and styles a reached ceiling as `destructive`, which reads as failure rather than completion. The economics are visible; the actions and their receipts are not.

## What the prompt asks for

- Apply hail, frost and heat damage once to yield and quality, not once per claim.
- Keep the sum of indemnity and aid within the documented loss bound, showing remaining room.
- Give disaster aid its own notice, documents and acre cap.
- Bound event loss by the campaign parameters.
- Keep the response score advisory: no cash and no erasing an unmitigated loss.
- Record each recovery attempt as held or not-held.
- Event card shows type, days active, magnitude and affected crops and animals.
- Damage receipt has one line per factor stamped "applied once".
- Recovery ledger footer reads "insurance $X + aid $Y = $Z of $B bound · $R room left" before any button, with estimates labelled.
- Aid application has whole-acre field bounded to cap, defaulted to affected acres, with "(cap N acres)" and a notice/documents checklist.
- Insurance claim and aid application are separate forms with separate pickers around one shared event picker.
- Response actions are a bounded multi-select with crew-hours per choice; score is a read-only grade.
- Each recovery action ends in a receipt with source, amount posted or reduced, new remaining room and "Back to ledger".
- Ledger, aid checklist and forms fit 360 px and pass axe.

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Event card with type, days active, magnitude, affected systems | partial | partial | no | `src/_astro/src/components/game/disaster-desk.tsx:67-90` (name, severity, days active/remaining, compound factor, affectedSystems, campaign) |
| Damage receipt with one line per factor, stamped "applied once" | no | no | no | `src/_astro/src/components/game/disaster-desk.tsx:88-90` says only `Affects …`; no factor lines |
| Recovery ledger with ceiling, posted total and remaining room | yes | partial | no | `src/_astro/src/components/game/disaster-desk.tsx:21-64` (text, native `progress`, per-source rows) |
| Per-source stacked segments and legend | partial | no | no | `src/_astro/src/components/game/disaster-desk.tsx:54-62` lists sources as text rows; no stacked segments |
| Aid with its own notice, documents and acre cap | partial | partial | no | `src/_astro/src/components/game/disaster-desk.tsx:94-137,263-284` (notice deadline, document checklist, pool remaining, acre cap, required documents) |
| Shared event picker with separate claim/aid pickers | no | partial | no | `src/_astro/src/components/game/insurance-claim-wizard.tsx:31-56` has no event picker; no aid form exists |
| Response actions as bounded multi-select with crew-hours per choice | partial | partial | no | `src/_astro/src/components/game/disaster-desk.tsx:180-216` lists taken/remaining actions and incident crew cost only after the fact |
| Response score advisory, no cash, no erasure | yes | yes | no | `src/_astro/src/components/game/disaster-desk.tsx:158-179,218-221` |
| In-dialog receipt for each recovery action | no | no | no | The desk renders no buttons; `enablingTool` is plain text at `src/_astro/src/components/game/disaster-desk.tsx:59,240,280` |
| Compounding recovery flagged as a finding | no | no | no | No held row; the ledger would simply sum sources (`src/_astro/src/components/game/disaster-desk.tsx:26-47`) |
| Empty state | yes | n/a | no | `src/_astro/src/components/game/disaster-desk.tsx:245-248` |
| Ceiling shown as completion, not error | no | no | no | `src/_astro/src/components/game/disaster-desk.tsx:31-35` uses a `destructive` badge for "ceiling reached" |

## Gaps

- The desk takes no `actions` and renders no `onOpenAction` (`src/_astro/src/components/game/disaster-desk.tsx:226-318`), so it cannot launch the claim, aid or response tools the prompt needs.
- Raw tool names appear on a player surface at `src/_astro/src/components/game/disaster-desk.tsx:59` (`via {source.enablingTool}`), `:240` (`next read: {view.enablingTool}`) and `:280`, violating the no-tool-name standard.
- No damage receipt: `src/_astro/src/components/game/disaster-desk.tsx:88-90` gives only `Affects {event.affectedSystems}`; there are no per-factor yield/quality lines and no "applied once" stamp.
- No aid form: `src/_astro/src/components/game/program-application-wizard.tsx:13` is a program/certification wizard with no notice or document checklist, and the aid documents render as static filed/missing rows (`src/_astro/src/components/game/disaster-desk.tsx:117-137`).
- Acre handling is loose: `src/_astro/src/components/game/disaster-desk.tsx:228` takes `maxAcres` from the first aid kind only and compares it with `event.acres` at `:95-97`; with several aid kinds the cap shown may belong to a different program. There is no bounded, defaulted acre input.
- The "ceiling reached" state is a `destructive` badge (`src/_astro/src/components/game/disaster-desk.tsx:31-35`), which reads as an error rather than the intended completion of the documented bound.
- The required footer cannot exist without a commit button; the ledger shows only posted and remaining (`src/_astro/src/components/game/disaster-desk.tsx:37-47`).
- The response recap prints incident ids and raw action names (`src/_astro/src/components/game/disaster-desk.tsx:186-213`); the letter grade is correctly "Not published" (`:174-178`) so the prompt's "letter plus words" cannot be met from engine data.
- No recovery receipt and no held row, so a second posting would look like ordinary extra money.

## Proposed UX

- **Disaster desk (Office tab):** event cards first, then recovery ledger, then aid, then response; one column at a time (`src/_astro/src/components/game/disaster-desk.tsx:226-318` is the host).
- **Event card:** severity in words, `Day 143–150 · 3 days left`, named affected crops and animals as chips, and a damage receipt block — one row per factor (`Hail −18% yield · quality −1 grade`) with a single `applied once` stamp and `one loss — every claim reads this receipt`.
- **Recovery ledger:** stacked bar with source segments, a labelled ceiling line, `$12,000 of $30,000 bound` and `$18,000 room left` as text. Each segment is focusable and reads its amount; legend repeats published state (`posted once`). Change the reached-ceiling badge to a completion tone.
- **Aid card:** `Apply for aid` opens the shared dialog with the event fixed, a notice checkbox, the document checklist, acres defaulted to affected acres and `(cap 320 ac)` beside the field. More options collapse. The primary button is never disabled without the footer naming and linking the missing item.
- **Claim card:** `File crop claim` opens the same shell with the policy picker only; the event stays fixed. Neither form inherits the other's inputs.
- **Response card:** actions as a bounded multi-select with `sandbags · 6 crew-hours · $900` per choice, a running total, and `Grade is advisory — no payment and no loss removed`.
- **Receipt stage:** after any recovery action, a panel with source, `$4,000 posted` or `Aid reduced to $1,200`, the new `$18,000 room left`, and `Back to ledger`.
- **Finding row:** if a second recovery posts for the event, hold it with `This event was already recovered — report it` until acknowledged; never style as a reward.
- **Flow:** event → damage receipt → ledger → aid or claim → receipt → ledger updates once. Keep the existing empty state copy.
- Reuse the action dialog shell, insurance claim wizard, Programs desk checklist patterns, work-order desk for crew-hours and the journal; add no new desk.

## Data and server needs

- Project a damage receipt per event: factor, `yieldPct`, `qualityDelta`, `appliedOnce` and the claims that read it. The engine owns damage; the UI only displays it.
- Add an aid-application preview payload: event, program kind, `maxAcres`, required documents with filed state, `affectedAcres`, estimated aid and remaining room, with an estimate marker and "Estimate unavailable" fallback.
- Keep the event picker shared but carry `eventId` into both forms; claim gets `policyId`, aid gets `programKind`, never both.
- Extend `DisasterRecoverySourceView` with `postedOnce` and a duplicate flag, and project a held finding row.
- Publish per-action response cost and crew-hours so the multi-select can show them before commitment.
- Use the existing `unpublished` list for a missing ceiling or remaining-room figure so the ledger says "Unavailable", never `$0` (`src/_astro/src/components/game/disaster-desk.tsx:289-302`).
- Apply `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:255-278`); recovery amounts and caps are player-visible.

## Accessibility

- The ceiling is text plus line plus native `progress` (`src/_astro/src/components/game/disaster-desk.tsx:48-53`); add `aria-valuetext` with posted and ceiling amounts so the ratio is not the only reading.
- Ledger segments are focusable in source order and read their amount as text; the legend repeats it.
- The damage receipt is a table with factor rows, percent plus bar for yield and a grade word for quality; money carries currency.
- Response grade reads `Score 78/100 — advisory` (or a letter if the engine ever publishes one), never a bare number.
- Reduced motion: the stacked bar settles without sliding; the stamp appears without a stamp animation.
- Keyboard: event card → ledger segments → aid card → dialog; Escape closes with a discard guard and returns focus to the aid card.
- At 360 px the ledger stacks bar above legend, checklist collapses to rows, ceiling line stays visible, checklist targets are 44 px.

## Player mental model and learnability

- **Prerequisites:** insurance and aid are different programs, and a response is what you do during the event.
- **Likely misconception:** every source pays the full loss, and a good response score pays more. The ledger ceiling and advisory recap correct both.
- **First success:** seeing the damage applied once and the remaining room shrink exactly once.
- **Teaching order:** damage receipt → insurance → aid documents → ceiling → response.
- **Safe practice:** practice mode with a replayable simulated storm; every recovery action is previewed.

## Usability risks

- **The damage looks applied per claim** — prevention: one shared receipt stamped "applied once" and referenced by every claim; recovery: the event card shows the single loss.
- **The ceiling is invisible or reads as failure** — prevention: always show the ceiling line and remaining room, with completion tone at the bound; recovery: the aid decision explains any reduction.
- **The aid button disabled with no visible cause** — prevention: footer names missing documents and links each; recovery: checklist keeps entered values.
- **The response score read as cash** — prevention: "advisory — no payment" beside the score and no cash line; recovery: recap explains what the score does not do.
- **An unpublished ceiling reads as zero room** — prevention: "Remaining room: unavailable" as words, never `$0`; recovery: ledger links to the bound reference.
- **Trust risk — a second recovery posts silently** — prevention: the ledger is the single source and marks "posted once"; recovery: the duplicate is held as a finding.
- **Disabled-option risk — a held lot blocks the apply button** — prevention: the footer names the missing document or cap; recovery: the checklist row opens the clearing action.

## Emotional experience and pacing

- **Before:** urgency and opportunism — a storm is both threat and chance.
- **During:** the scramble, then the sobering arithmetic of the ceiling.
- **After:** acceptance and a clearer sense of what insurance is for.
- **Peak and ending:** the peak is the ledger meeting the ceiling exactly once; the ending is a response grade that stands on its own. Remove the feeling of profiting from disaster.

## Juice and feedback moments

- **Damage applied once** (level 2): one receipt line per factor settles and a single stamp appears; reduced motion: static stamp; sound: none.
- **Ceiling reached** (level 2): the ledger bar meets the line and remaining room reads `$0 — bound reached`; reduced motion: final numbers; sound: one low note, opt-in.
- **Compounding recovery** (level 3, a finding): the extra line is held with a text banner until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- How much aid paperwork should a student see before the desk becomes form-filling?
- Should the response grade ever affect anything beyond the recap — reputation, crew morale, next-season readiness?
- Is a compound event best taught as one event with several factors or two events sharing a receipt?
- If no letter grade is published, should the recap show the 0–100 score alone or map it to words it defines itself?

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
- [ ] No raw tool name, JSON or event/program id appears on the aid, insurance or response surfaces.
- [ ] The acre field is whole-number, bounded by the cap, defaulted to affected acres and unit-labelled; a missing figure reads "unavailable", never 0.
- [ ] The ledger shows sources, total against ceiling and remaining room before any commitment, with estimates labelled.
- [ ] Every recovery action ends in an in-dialog receipt with source, amount and new remaining room.
- [ ] The claim, aid and response forms share one shell; Escape closes with a discard guard and focus returns to the invoking card.
- [ ] At 360 px the ledger and aid checklist do not overflow, and an axe scan reports no serious/critical violations.
- [ ] A test names the behaviour: stacking insurance and aid past the bound reduces aid and the ledger shows the ceiling.

## Core dependencies (out of scope)

- Loss factors and event loss bounds are engine authority; the UI displays them.
- Aid eligibility and insurance readiness are separate engine gates; the UI shows each checklist.
- Response scoring is engine authority and advisory; the UI never converts it to cash.
- Ledger posting is settlement; the UI never computes the recovery.
- If the engine does not publish a remaining-room figure, the ledger shows "Unavailable" rather than an estimate.
