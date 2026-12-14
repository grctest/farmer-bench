# Non-crop insurance claims - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/68-noncrop-insurance-claim-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine already carries a 30-day notice clock, an 80% coinsurance requirement with a payout penalty, a bounded loss from the recorded incident, a lapsed-policy rule and a one-claim-per-event key; but the dashboard's claim wizard shows no coinsurance meter or countdown, the policy card has no structure context or payout preview, and there is no claim history, adjuster step or duplicate-claim surface, so the lesson "under-insure and you get less" cannot be learned before a loss.

## What the prompt asks for

- Coverage made understandable: sum insured, replacement value, coverage share and the coinsurance rule in plain language.
- The 80% coinsurance lesson taught gently, with a meter showing why before a claim.
- The notice deadline visible: a 30-day countdown from the damage date, with reminders.
- Recovery bounded honestly: the payout capped by the priced event, never by a player-entered loss number.
- One claim, one posting: no duplicate indemnity from refiling.
- Guided Farm: an Insurance cabinet card, a Structure detail `Policy` tab, and claim reminders in the inbox after damage.
- Manual: Money & Risk > Insurance (buy, file, view) with a schema-driven claim form.
- AI cockpit: the policy read, the notice date, the adjuster step and the posted indemnity.
- Actions for buying or changing a policy, viewing status, filing, completing documents, viewing the payout preview and appealing a denial.
- A policy card, coinsurance meter, four-step claim wizard, notice countdown, claim history and empty state.
- Warnings for a closing window, low coverage and an existing claim; never hiding the coinsurance reduction, the event cap or the deadline.
- Failure states for a closed window, an already-paid event, an adjuster not yet visited and a denial with its appeal evidence.
- A scheduled adjuster appointment, a coverage monitor and the model's policy choice, filing date and payout.
- Keyboard path, a coverage bar with numbers and a sentence, written dates, inline field errors and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy list and terms | partial | partial | no | Policies read from records `finance-plan.ts:479-500`; Money desk `finance-desk.tsx:247,388` |
| Sum insured versus replacement value | partial | partial | no | `policyDetail` reads coverage, premium, deductible `finance-plan.ts:502-540`; no replacement value or share |
| Coinsurance meter and payout sentence | no | no | no | Engine requirement 80% `non-crop-insurance.ts:60`; penalty `67-80`; nothing renders it |
| 30-day notice countdown from damage | no | no | no | Notice window `non-crop-insurance.ts:100-116`; warnings only when a policy deadline is within 14 days `insurance-plan.ts:187-195` |
| File a claim | partial | partial | no | Guided wizard `finance-desk.tsx:508-519` + `insurance-claim-wizard.tsx`; tool `insurance.ts:1446` |
| Payout preview bounded by the event | partial | partial | no | Indemnity read from policy fields and labeled estimate `insurance-plan.ts:208-221`; engine resolves the loss `non-crop-insurance.ts:703-734` |
| Player-entered loss ignored or clamped | yes | yes | yes | Tool description: `lossCents` is a hint clamped to the documented loss `insurance.ts:1450-1452` |
| Duplicate claim refused with the existing claim | no | partial | no | Settled-claim key `non-crop-insurance.ts:378-402`; engine refusal, no UI surface |
| Adjuster step | no | no | no | No appointment view or tool in the wizard |
| Claim history | partial | partial | no | Claim records are picked up by `policyRows` `finance-plan.ts:479-500`; no dedicated history |
| Denial reason and appeal path | no | no | no | Appeal window field read only `finance-plan.ts:520-540`; no appeal action in the wizard |
| Empty state | yes | yes | no | `No insurance policy is on file.` `insurance-claim-wizard.tsx:118-121`; `No insurance activity` path in the Money desk |
| Structure-specific policy tab | no | no | no | Wizard selects a policy record, not a structure `insurance-claim-wizard.tsx:29-36` |
| Model's policy, filing date and payout | no | no | no | `claim_non_crop_loss` maps to `other` `decision-trace.ts:85-97` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- Coinsurance is invisible before the loss. The 80% requirement and penalty factor exist (`non-crop-insurance.ts:60,67-80`), but `policyDetail` exposes only coverage, premium, deductible, expiry and claim status (`finance-plan.ts:502-540`), and the wizard preview repeats those fields (`insurance-plan.ts:171-178`).
- There is no countdown. The engine has a 30-day notice window (`non-crop-insurance.ts:100-116`) and the night posts notices (`insurance-night.ts:23-45,60-120`), but the UI only warns when an arbitrary policy deadline field is within 14 days (`insurance-plan.ts:187-195`).
- The wizard is policy-first, not damage-first. It opens with a policy picker (`insurance-claim-wizard.tsx:113-147`) rather than the storm event, structure and deadline, so the player must already know which policy covers which building.
- The payout preview is not bounded in the UI. It displays an indemnity from a policy field or `estimate at adjuster review` (`insurance-plan.ts:208-221`) but never shows the event cap, the coinsurance reduction or the deductible arithmetic.
- No duplicate surface. The engine keys a settled claim (`non-crop-insurance.ts:378-402`) but the wizard does not mark an existing claim for the event or show it after a refusal.
- No adjuster, no documents step. The four-step vision (damage, documents, adjuster, payout) is a three-step policy/incident/review wizard (`insurance-claim-wizard.tsx:76-81`) with no appointment or evidence checklist.
- No claim history and no appeal. The denial reason and appeal path have nowhere to live; `appealDaysLeft` is read but unused (`finance-plan.ts:520-540`).
- No structure context. Nothing ties a policy to a bin or barn card; the `Policy` tab on a structure does not exist.
- The AI cockpit cannot show the claim: `claim_non_crop_loss` is `other` in the decision trace (`decision-trace.ts:85-97`).

## Proposed UX

- **Insurance cabinet card** on the farmstead map: insured structures with sum insured, coverage share as a small bar plus `62% of replacement`, and the next notice day. One `Add policy` action; details open the Money desk.
- **Structure Policy tab** on a bin or barn: replacement value, sum insured, coverage share bar, premium, status and next notice day; `Change coverage` opens the policy form with the coinsurance sentence live.
- **Coinsurance meter**: a two-marker bar (`you insured $60,000` versus `80% of replacement $80,000`) with one sentence: `At this coverage you would recover about 62% of a loss.` The sentence updates as the sum insured changes and is never color-only.
- **Damage event card** in the inbox and on the structure: `Storm on day 214 damaged the north bin roof. File within 30 days - by day 244.` with `File claim` and `View policy`.
- **Claim wizard**, four calm steps: (1) damage details with the date and a read-only event description; (2) documents as a checklist (photos, adjuster report) with inline errors; (3) adjuster appointment with the scheduled day; (4) payout preview with `event loss`, `coinsurance factor`, `deductible`, `indemnity estimate` and `This is an estimate; the engine settles.`
- **Claim history** table: date, structure, filed day, status, amount and a `Why` expander that shows the coinsurance arithmetic for a paid claim or the denial reason plus `Appeal` for a denied one.
- **Duplicate guard card**: `A claim for this event was already paid on day 220 - $8,400.00. Refiling will not pay twice.` with `View claim history`.
- **Primary flow**: damage notice > structure policy > file > documents > adjuster > preview > indemnity > rebuild.
- **Empty state**: `No structures insured. Build a bin or barn, then add a policy.`

## Data and server needs

- Project sum insured, replacement value, coverage share, coinsurance requirement and expected payout share into the policy view (`non-crop-insurance.ts:60-98,613-628`); `PolicyDetail` currently lacks them (`finance-plan.ts:502-540`).
- Project the damage event (structure, day, cause, priced loss, notice deadline) and the countdown from the recorded loss day (`non-crop-insurance.ts:100-116,632-701`).
- Include the bounded indemnity preview with its components (event loss, coinsurance factor, deductible) from the engine (`non-crop-insurance.ts:83-98,120-150`), not from a policy string.
- Expose existing claims per event from the settled-claim key (`non-crop-insurance.ts:378-402`) so the wizard can mark and explain duplicates.
- Project an adjuster appointment as a scheduled day and a documents checklist; add a tool if the engine does not have one.
- Type the claim records for a history view, including denial reason and appeal window (`finance-plan.ts:520-540`).
- Map `claim_non_crop_loss` to an insurance domain in the decision trace (`decision-trace.ts:85-97`).

## Accessibility

- Keyboard path: damage card > policy > claim wizard > documents > adjuster > preview > confirm; focus moves to the result and returns to the structure.
- Coverage uses a bar with numbers and a sentence, never color alone; the coinsurance markers are text labels on the bar.
- Dates are written out (`day 244`) and deadlines are also announced in words (`18 days left`).
- Form labels sit above inputs and errors next to the field; input is preserved on a failed submit.
- Reduced motion disables the adjuster animation; the payout preview is static and fully readable.
- Money and percentages use tabular figures with units.

## Player mental model and learnability

- **Prerequisites:** the student owns a structure, knows what it would cost to replace, and has seen an insurance policy or premium.
- **Likely misconception:** insurance pays what the loss was worth. It pays a share bounded by the sum insured and the 80% coinsurance rule, so the coinsurance meter must show the payout fraction before a loss.
- **First success:** read the policy, file one claim after a storm, complete the adjuster report and receive the indemnity.
- **Teaching order:** read sum insured versus replacement, learn the coinsurance meter, file within 30 days, follow the adjuster, then read the payout.
- **Safe practice:** a guided policy on the starter bin and a walkthrough claim with the deadline visible.

## Usability risks

- **Missing the 30-day notice window** - prevention: the countdown starts at the damage event and appears in the inbox; recovery: after the window closes the card explains it and points to next year's policy options.
- **Under-insuring without realizing** - prevention: the coinsurance meter shows `you insured` versus `80% of replacement` with the expected payout share; recovery: the policy tab offers a coverage change before the next event.
- **Refiling the same event** - prevention: the claim card marks an existing claim for the event; recovery: the refusal shows the existing claim and pays nothing.
- **Expecting a player-entered loss number to set the payout** - prevention: the payout preview is bounded by the priced event; recovery: the settlement explains each reduction.

## Emotional experience and pacing

- **Before:** alarm at the storm damage, then a search for the policy.
- **During:** paperwork pressure - deadline, documents, adjuster.
- **After:** relief at the payout; honest frustration if coinsurance cut it down.
- **Peak and ending:** the adjuster's payout preview is the peak; the indemnity posting and the rebuild choice are the ending. Remove the feeling that the policy was a trap.

## Juice and feedback moments

- **Damage event** (level 1): the structure card shows the damage and the notice deadline starts; reduced motion: same; sound: none.
- **Coinsurance meter** (level 1): the two markers and the payout sentence update as coverage changes; reduced motion: same; sound: none.
- **Claim paid** (level 3, first non-crop claim): the indemnity posts and the structure's repair options appear; reduced motion: final amount and options; sound: approval stamp, opt-in.
- **Denied claim** (level 2): the reason and the appeal path appear in the claim history; reduced motion: static card; sound: none.

## Open questions

- Is a 30-day window generous enough in a game with seasons and skipped days?
- Should the game ever allow insuring after a loss is known, or is that exploit closed?
- Do students understand coinsurance better from the meter or from a sample-loss sentence?
- Should the first policy default to full coinsurance coverage, or to under-insurance so the lesson lands?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy a policy and file a claim without reading JSON or a tool name.
- [ ] The coinsurance rule is explained with the expected payout fraction before a loss.
- [ ] The 30-day notice deadline is visible from the damage event onward.
- [ ] The payout is bounded by the event and never by a player-entered loss amount.
- [ ] A duplicate claim is refused and the existing claim is shown.
- [ ] The indemnity appears in the journal/inbox exactly once.
- [ ] A late or denied claim is explained with the next available action.

## Core dependencies (out of scope)

- The coinsurance requirement, penalty formula, notice window and payout math are engine calibration.
- Event magnitude pricing comes from the event system.
- Policy encoding/decoding and premium rates are engine rules.
- Night posting of the indemnity is a finance-system behavior.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Coinsurance is invisible before the loss. The 80% requirement and penalty factor exist (`non-crop-insurance.ts:60,67-80`), but `policyDetail` exposes only coverage, premium, deductible, expiry and claim status (`finance-plan.ts:502-540`), and the wizard preview repeats those fields (`insurance-plan.ts:171-178`).
  - There is no countdown. The engine has a 30-day notice window (`non-crop-insurance.ts:100-116`) and the night posts notices (`insurance-night.ts:23-45,60-120`), but the UI only warns when an arbitrary policy deadline field is within 14 days (`insurance-plan.ts:187-195`).
  - The wizard is policy-first, not damage-first. It opens with a policy picker (`insurance-claim-wizard.tsx:113-147`) rather than the storm event, structure and deadline, so the player must already know which policy covers which building.
  - The payout preview is not bounded in the UI. It displays an indemnity from a policy field or `estimate at adjuster review` (`insurance-plan.ts:208-221`) but never shows the event cap, the coinsurance reduction or the deductible arithmetic.
  - No duplicate surface. The engine keys a settled claim (`non-crop-insurance.ts:378-402`) but the wizard does not mark an existing claim for the event or show it after a refusal.
  - No adjuster, no documents step. The four-step vision (damage, documents, adjuster, payout) is a three-step policy/incident/review wizard (`insurance-claim-wizard.tsx:76-81`) with no appointment or evidence checklist.
  - No claim history and no appeal. The denial reason and appeal path have nowhere to live; `appealDaysLeft` is read but unused (`finance-plan.ts:520-540`).
  - No structure context. Nothing ties a policy to a bin or barn card; the `Policy` tab on a structure does not exist.
  - The AI cockpit cannot show the claim: `claim_non_crop_loss` is `other` in the decision trace (`decision-trace.ts:85-97`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
