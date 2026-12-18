# Non-crop insurance claims - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/68-noncrop-insurance-claim-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine implements the whole loop: an asset-backed policy with a deductible, an 80% coinsurance requirement, a 30-day notice window derived from the recorded loss, a payout bounded by the documented loss and the sum insured, a settled-claim key that refuses duplicates, a Night-posted premium and a `get_non_crop_insurance` read that returns the coinsurance percentage; but the dashboard keeps non-crop policies in an encoded application string that no surface lists, the "Guided claim" wizard cannot see them and opens the non-crop claim action even for a crop policy, there is no coinsurance meter or notice countdown, and the claim form still invites loss numbers the engine deliberately ignores.

## What the prompt asks for

- Coverage made understandable: sum insured, replacement value, coverage share and the coinsurance rule in plain language.
- The 80% coinsurance lesson taught gently before a claim, with a meter explaining why under-insuring pays less.
- The 30-day notice deadline visible from the damage date, with reminders.
- Recovery bounded honestly by the priced event, never by a player-entered loss number.
- One claim, one posting: refiling the same event pays nothing.
- Guided Farm: an Insurance cabinet card, a Structure detail Policy tab and claim reminders in the inbox.
- Manual: More Tools > Money & Risk > Insurance with a schema-driven claim form.
- AI cockpit: a claims job view with the policy read, notice date, adjuster step and posted indemnity.
- A claim wizard: damage details, documents, adjuster, payout preview and confirm.
- A coinsurance meter with two markers and a sentence such as "At your coverage you would recover about 62% of a loss."
- A structure picker (already-insured structures disabled with the reason), a sum-insured field bounded by replacement value and a damage-date picker defaulting to the event day.
- Warnings for a closing notice window, low coverage and an existing claim, plus a receipt itemizing the coinsurance reduction.
- A late or denied claim that explains itself and points to the next action.
- Accessibility: keyboard path, bar plus numbers plus sentence, written dates, persistent labels, inline errors, 360 px stacking, 44 px targets and an axe-clean policy tab and wizard.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Insurance cabinet / entry point | no | partial | no | Only the Finance desk's policy table and a `Guided claim` button exist (`src/_astro/src/components/game/finance-desk.tsx:879`, `:1148-1156`); there is no cabinet card. |
| Structure Policy tab | no | no | no | The Storage desk's structure detail has capacity, condition, prep and storm badges and no policy section (`src/_astro/src/components/game/storage-desk.tsx`). |
| Policy readable: sum insured, replacement, coverage share | no | partial | no | The policy drawer prints generic record fields only (`src/_astro/src/components/game/finance-desk.tsx:2099-2119`); non-crop policies are encoded strings in `programsState.applications` (`src/farmbench/engine/non-crop-insurance.ts:452`), and the state stores only a count (`src/farmbench/engine/state/types.ts:255`). |
| 80% coinsurance explained and metered | no | no | no | The rule is engine-only (`src/farmbench/engine/non-crop-insurance.ts:58-96`, `:885-905`); `coinsurancePct` is returned by `get_non_crop_insurance` (`src/farmbench/tools/registry/insurance.ts:1190-1220`) but no component plots it. |
| Sum insured bounded by replacement | no | no | no | The enroll handler accepts any positive whole-cent sum insured (`src/farmbench/tools/registry/insurance.ts:1266-1360`); the form has no maximum and no replacement value shown. |
| 30-day notice countdown | no | partial | no | The window is engine truth (`src/farmbench/engine/non-crop-insurance.ts:98-116`; `src/farmbench/tools/registry/insurance.ts:1109-1155`), but it starts from the recorded incident or event day and nothing shows it in advance; only a renewal deadline exists (`src/farmbench/engine/observe-alerts.ts:849-855`). |
| File a claim | partial | partial | no | `claim_non_crop_loss` is in the catalog (`src/_astro/src/game/action-catalog.ts:1346-1352`) with `policyId`, `eventId`, `lossCents`, `lossDay`, `reportedDay` (`src/_astro/src/game/action-fields.ts:961-967`); none of the id fields has options (`src/_astro/src/game/entity-options.ts:470` aliases `policyId` to a missing source). |
| Payout bounded by the event | yes | yes | no | `resolveNonCropLoss` clamps the hint to the documented loss (`src/farmbench/engine/non-crop-insurance.ts:697-...`); the receipt prints settlement-shaped detail keys (`src/_astro/src/components/game/action-dialog.tsx:984-1006`; `src/_astro/src/game/settlement-preview.ts:44-60`), and insurance is not a dry-run domain so nothing previews it (`src/farmbench/tools/registry.ts:235-247`). |
| Duplicate claim refused and existing shown | partial | partial | no | The settled key refuses it (`src/farmbench/tools/registry/insurance.ts:1442-...`); the UI only shows the `ALREADY_FILED` text after submit (`src/_astro/src/game/language.ts`). |
| Claim history | no | no | no | No component lists claims; the policy table is policies, not claims (`src/_astro/src/components/game/finance-desk.tsx:2018-2070`). |
| Appeal a denial | no | partial | no | `appeal_insurance_denial` is a raw tool (`src/farmbench/tools/registry/insurance.ts:948`), absent from the catalog; the drawer's appeal-days row appears only if a record carries that field (`src/_astro/src/components/game/finance-desk.tsx:1084-1090`). |
| Guided claim wizard | partial | no | no | It lists records whose kind reads like an insurance policy (`src/_astro/src/components/game/insurance-claim-wizard.tsx:31`), picks the first matching available action by regex (`:46-49`), and prefills the policy id and acres (`:64-70`). |
| AI cockpit claims job view | no | no | partial | The decision trace groups the claim call under its domain; there is no notice date, coinsurance or payout summary. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- Non-crop policies are invisible: they are encoded strings in `applications` (`src/farmbench/engine/non-crop-insurance.ts:452`) and `extendedSystems.nonCropInsurance` stores only a count (`src/farmbench/engine/state/types.ts:255`), so the record walker never produces a policy record (it skips `events`, `notices`, `scheduled`, `memory` and other raw keys, `src/_elysia/app/src/sessions/records.ts:18-31`) and the Finance desk policy table cannot list one.
- The Guided claim wizard therefore offers only crop policies, and because the catalog orders `claim_non_crop_loss` before `claim_prevented_planting` and `enroll_insurance` (`src/_astro/src/game/action-catalog.ts:1346-1366`), it opens a non-crop claim form prefilled with a crop policy id - which the engine answers with `UNKNOWN_POLICY` (`src/farmbench/tools/registry/insurance.ts:1113-1117`).
- `enroll_non_crop_policy`, `renew_non_crop_policy` and `get_non_crop_insurance` are not in the guided catalog, so buying, renewing or reading the coinsurance percentage requires the raw tool index.
- The claim form's `policyId` is labelled "Policy" (`src/_astro/src/game/action-fields.ts:962`) while the enroll handler requires a machine, equipment or structure id (`src/farmbench/tools/registry/insurance.ts:1270-1295`); structures are offered under `structureId` (`src/_astro/src/game/entity-options.ts:450-460`), not under `policyId`, so the field says no policy records are available.
- `deductibleCents` must be below the sum insured and `renewalDay` must be today..365 (`src/farmbench/tools/registry/insurance.ts:1320-1360`), but the form states neither bound; the errors come back as a banner or a field message after submit (`src/_astro/src/components/game/action-dialog.tsx`).
- The claim form presents `lossCents`, `lossDay` and `reportedDay` as editable, bounded fields (`src/_astro/src/game/action-fields.ts:961-967`) although the read echoes `lossDay`/`reportedDay` and treats `lossCents` only as a clamped hint (`src/farmbench/tools/registry/insurance.ts:1119-1250`); no hint says so.
- `eventId` is free text with no options, even though open incidents are now projected into the turn context (`src/_elysia/app/src/protocol.ts:2753-2775`) and the catalog already builds incident targets for `respond_to_incident` (`src/_astro/src/game/action-catalog.ts:1666-1683`); the handler accepts `incidentId` too (`src/farmbench/tools/registry/insurance.ts:1134-1139`), but the form never exposes it.
- No coinsurance meter, no coverage-share sentence and no sample-loss line exist anywhere; the policy's `carriedCents`/`requiredCents` are only readable through the raw read tool (`src/farmbench/tools/registry/insurance.ts:1200-1216`).
- The notice deadline is not projected as a deadline or alert: `namedDeadlines` carries only the non-crop renewal (`src/farmbench/engine/observe-alerts.ts:849-855`), and the inbox has no damage-event reminder.
- There is no policy tab on a structure, no claim history and no adjuster appointment row; the "documents" step of the wizard does not exist.
- The receipt is now the shared `ToolReceipt` with settlement lines and a cash span when the result publishes both sides (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`; `src/_astro/src/components/common/game-ui.tsx:489-560`), but it has no coinsurance line, no before/after cash from the claim result and no repair options.
- The claim cannot be previewed: `insurance` is not in `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts:235-247`), so Review says "This cannot be previewed; confirming acts right away." (`src/_astro/src/components/game/action-dialog.tsx:426-427`).
- A lapsed policy is only announced by a notice and the renewal deadline; the claim card never shows `lapsed - re-enrol first` before the attempt.

## Proposed UX

- **Insurance card** in the Finance desk header area: `2 policies · 1 structure under-insured · next renewal day 210`, with `Add policy`, `File claim` and `History`. One card, no new desk.
- **Policy rows** from a projected non-crop policy list: `Grain bin 3 - insured $84,000 of $105,000 replacement - recovers 80% of a loss - premium $420 - renews day 210`, each with a status chip `active`, `lapsed - re-enrol` or `claim open`.
- **Coinsurance meter** in the policy sheet: a two-marker bar (`you insured 80%` versus `80% required`), the numbers as rows below it and the sentence `At your coverage you would recover about 80% of a loss`; editing the sum-insured field updates both live.
- **Policy builder** as three steps: asset (structures and machines with replacement value, already-insured rows disabled `insured until day 210`), sum insured (default 80% of replacement, bounded by it, with premium update), deductible and renewal day (defaults shown, bounds stated). Review: `premium $420 · you pay $420 · recovers 80% · cash $4,120 -> $3,700`.
- **Claim flow** as a card, not only a form: pick the policy, pick the damage (`Bin roof - storm - day 132` from recorded incidents or the active event), read `File within 30 days: 18 days left`, then the payout preview `event loss $9,000 · coinsurance 80% · deductible $500 · indemnity $7,000 (estimate)` with the reduction itemized.
- **Documents step** with a short checklist (adjuster report, photos) and each item's state, then an adjuster row `visit scheduled day 135`.
- **Receipt** in the dialog: `Claim filed day 132 - indemnity $7,000.00 (estimate) - $2,000.00 coinsurance and deductible reduction`, with `View claim`, `Repair the bin` and `Done`.
- **Claim history** rows: structure, event, filed day, notice state, amount, status, and the appeal link when a denial is recorded.
- **Refusal cards** that keep the chosen policy: late -> `See next year's policy options`; duplicate -> `View the claim for this event`; lapsed -> `Re-enrol`; no loss record -> `File the damage report first`.
- **Manual and AI cockpit**: the raw form names `Structure or machine`, the notice days and `loss amount is read from the event` in its header, and the cockpit strip reads `non-crop claim - bin roof - filed day 132 - notice met - paid $7,000`.
- **Inbox reminders**: `Bin roof damage - file within 18 days` and `Policy renews in 7 days - $420`.

## Data and server needs

- Project the decoded non-crop policies (asset id and display name, sum insured, replacement value, carried, required, premium, renewal day, deductible, claim count, lapse state) into a typed desk view; they currently exist only as encoded strings (`src/farmbench/engine/non-crop-insurance.ts:452-520`; `src/farmbench/tools/registry/insurance.ts:1266-1400`).
- Project `get_non_crop_insurance`'s read (payout, `coinsurancePct`, `requiredCents`, `noticeMet`, `renewalDay`, `alreadySettled`) into the policy and claim cards so the preview is engine-computed, not client math (`src/farmbench/tools/registry/insurance.ts:1190-1225`).
- Add the recorded incidents and active events as id-plus-label options for a claim's damage record (`src/_elysia/app/src/protocol.ts:2753-2775`; `src/_astro/src/game/action-catalog.ts:1666-1683`), or add the accepted `incidentId` argument to the form.
- Add `enroll_non_crop_policy`, `renew_non_crop_policy` and `get_non_crop_insurance` to `src/_astro/src/game/action-catalog.ts` with curated labels, replacing the "Policy" id field with the real structure/machine picker.
- Emit the 30-day notice deadline as a named deadline from the loss day, and a renewal premium deadline from `renewalDay`, so the journal and finance calendar carry them (`src/farmbench/engine/observe-alerts.ts:590`).
- Keep the coinsurance requirement, penalty formula, notice window and payout math in the engine; the UI displays them (`src/farmbench/engine/non-crop-insurance.ts:58-151`).

## Accessibility

- Keyboard path: Insurance card -> policy row -> policy sheet -> claim card -> document checklist -> receipt.
- Coverage is a bar plus two numeric rows plus a sentence, never colour alone; the meter's accessible name repeats the sentence.
- Dates are written as `Year 1, day 132` with `18 days left`; the deadline is also announced in words.
- Form labels stay above their inputs and each error sits beside its field (`deductible must be below the sum insured`), not only in a banner.
- At 360 px the meter drops below its bar as two labelled rows, the claim steps stack and the wizard becomes a bottom sheet; the stepper, checkboxes and date field keep 44 px targets.
- Reduced motion disables the adjuster animation and any count-up; the final indemnity is shown.

## Player mental model and learnability

- **Prerequisites:** the student owns a structure, knows roughly what it would cost to rebuild, and has seen a premium or a deductible.
- **Likely misconception:** insurance pays what the loss was worth. It pays a share bounded by the sum insured and the 80% coinsurance requirement (`src/farmbench/engine/non-crop-insurance.ts:58-96`), so the meter must show the recovery fraction before a storm.
- **First success:** read the policy, file one claim after a recorded storm, complete the documents and receive the indemnity in the receipt.
- **Teaching order:** read sum insured versus replacement, learn the meter with a sample loss, file inside the window, follow the adjuster, then read the itemized reduction.
- **Safe practice:** a guided policy on the starter bin with a walkthrough claim whose deadline is wide, and no deductible sting on the first claim.

## Usability risks

- **Missing the 30-day window** - prevention: the countdown starts at the damage record and sits on the claim card and inbox; recovery: a closed window explains itself and links to next year's policy options instead of a dead end.
- **Under-insuring without noticing** - prevention: the meter shows carried versus required and the expected recovery share; recovery: the policy sheet offers `Change coverage` before the next event.
- **Refiling the same event** - prevention: the claim card marks an existing claim for the event; recovery: the refusal shows it and pays nothing.
- **Expecting the typed loss to set the payout** - prevention: the loss field is read-only with `from the recorded event`, and the preview names each reduction; recovery: the settlement explains the clamp.
- **Trust risk: the guided claim opening the wrong claim type** - prevention: the wizard lists only actions valid for the selected policy; recovery: a refusal offers the right action by name.
- **The "Policy" field asking for an asset id** - prevention: the field is a structure/machine picker labelled `Structure or machine`; recovery: the error names the accepted asset classes.
- **A disabled or empty id field with no reason** - prevention: `No insured structures yet - build a bin or barn first`; recovery: the policy builder's asset step.

## Emotional experience and pacing

- **Before:** alarm at the storm damage, then a search for the policy.
- **During:** paperwork pressure - deadline, documents, adjuster - softened by a visible countdown.
- **After:** relief at the payout; honest frustration if coinsurance cut it down, with the reason in front of them.
- **Peak and ending:** the adjuster's payout preview is the peak; the posted indemnity and the repair choice are the ending. Remove the feeling that the policy was a trap.

## Juice and feedback moments

- **Damage recorded** (level 1): the structure row gains a `damaged` chip and the notice countdown starts; reduced motion: same; sound: none.
- **Coinsurance meter** (level 1): the two markers and the recovery sentence move as the sum insured changes; reduced motion: same; sound: none.
- **Claim paid** (level 3): the indemnity posts and the structure's repair options appear; reduced motion: final amount and options; sound: approval stamp, opt-in.
- **Duplicate refused** (level 1): the existing claim appears beside the attempt; reduced motion: same; sound: none.

## Open questions

- Is a 30-day window generous enough when a season can skip days in a few clicks?
- Should a policy ever be sellable after a loss is known, or is that exploit properly closed?
- Do students learn coinsurance faster from the meter or from a sample-loss sentence with dollars?

## Acceptance criteria

- [ ] A student can buy a policy and file a claim without reading JSON or a tool name.
- [ ] The coinsurance rule is explained with an expected recovery fraction before a loss.
- [ ] The 30-day notice deadline is visible from the damage record onward.
- [ ] The payout is bounded by the event and never by a player-entered loss amount, and the form says the loss is read from the event.
- [ ] A duplicate claim is refused and the existing claim is shown.
- [ ] The indemnity appears in the journal/inbox exactly once.
- [ ] A late, lapsed or denied claim is explained with the next available action.
- [ ] No raw tool name, JSON or policy id appears on the card or claim flow; structures are named and the claim is described by event.
- [ ] Every number is bounded and unit-labelled: sum insured is capped at replacement value, and the indemnity carries $ and an `(estimate)` tag until settlement.
- [ ] Current state sits beside the choice: the existing policy, recovery share and notice days left are visible while filing.
- [ ] The claim flow ends in an in-dialog receipt that itemizes the payout and the coinsurance reduction.
- [ ] A 360 px render of the policy sheet and claim card has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The coinsurance requirement, penalty formula, notice window and payout math are engine calibration.
- Event magnitude pricing comes from the event system.
- Policy encoding/decoding and premium rates are engine rules.
- Night posting of the premium and indemnity is a finance-system behaviour.
- Whether a policy may be bought after a known loss is an engine rule; the UI can only reflect it.
