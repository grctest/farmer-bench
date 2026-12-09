# Non-crop insurance claims - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/68-noncrop-insurance-claim-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `enroll_non_crop_policy`, `renew_non_crop_policy`, `claim_non_crop_loss` and `appeal_insurance_denial` exist, but there is no Insurance cabinet, policy card, coinsurance meter, claim wizard or notice countdown; insurance tools also cannot be previewed.

## What the prompt asks for

- An Insurance cabinet card and a Structure -> Policy tab showing sum insured, replacement value, coverage share, premium, status and next notice day.
- A coinsurance meter with two markers ("you insured" vs "80% of replacement") and a sentence such as "At your coverage you would recover about 62% of a loss".
- A claim wizard: damage details -> documents -> adjuster -> payout preview and confirm.
- A notice countdown: "File within 18 days of the damage date" with the exact date.
- Claim history rows and a claim result with a denial reason and an appeal path when available.
- A duplicate-claim refusal that shows the existing claim, and exactly one indemnity posting.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy or change a policy | partial | partial | no | `enroll_non_crop_policy` / `renew_non_crop_policy` via "More tools"; generic form |
| View policy and coverage | no | no | no | `get_non_crop_insurance` read tool; output is inbox text only |
| Coinsurance meter | no | no | no | Coinsurance math is in the engine; no projection |
| File a claim | partial | partial | no | `claim_non_crop_loss`; generic form |
| Notice countdown | partial | partial | no | Deadline may appear in `context.deadlines` (`journal-panel.tsx:261`) but not with claim context |
| Claim history | no | no | no | Records list ids only (`records-dialog.tsx`) |
| Payout preview | no | no | no | Insurance domain is not in `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts:218`), so Preview returns `DRY_RUN_UNSUPPORTED` |
| Denial and appeal | partial | partial | no | `appeal_insurance_denial`; generic form |

## Gaps

- `action-catalog.ts` has no insurance verb; every insurance tool sits in "More tools" under a humanized name.
- `TurnContext` (`protocol.ts:647`) has no policy, structure, coverage, coinsurance, claim or notice data.
- The ActionDialog's Preview button is offered for all actions but will fail for insurance tools with "This tool does not support dry-run preview" (`manager.ts:689-697`); the UI does not hide or explain it.
- There is no claim wizard, no adjuster step display and no claim history.
- A denial appears only as a code/message in the journal; the appeal action is not linked to it.

## Proposed UX

- **Insurance cabinet card** on the farmstead: policies, total coverage, next notice day and a "Review coverage" button.
- **Policy card**: structure name, sum insured, replacement value, coverage-share bar with numbers, premium, status and next notice day.
- **Coinsurance meter**: two-marker bar plus the plain sentence about expected recovery at a sample loss; a "What if I insured more?" mini-slider that shows the premium/coverage trade-off without committing.
- **Claim wizard** (4 steps): damage details (date, description), documents (photos, adjuster report with a checklist), adjuster appointment day, payout preview and confirm; a stepper shows progress and each step is resumable.
- **Notice countdown**: a prominent "X days left" chip with the exact date, plus an inbox reminder.
- **Claim history** table: date, structure, filed day, amount, status, and an Appeal button on denied rows.
- **Duplicate state**: "A claim for this event already exists" with a link to it.
- **Primary flow**: damage event in inbox -> cabinet -> policy -> file claim -> documents -> adjuster -> preview -> confirm -> indemnity receipt -> rebuild.

## Data and server needs

- Add `NonCropPolicyView`: `policyId`, `structureId`, `sumInsuredCents`, `replacementValueCents`, `coverageSharePct`, `coinsuranceRequirementPct`, `premiumCents`, `status`, `noticeDeadlineDay`.
- Add `ClaimView`: `claimId`, `eventId`, `damageDay`, `filedDay`, `status`, `documents` (kind, complete), `adjusterVisitDay`, `payoutPreviewCents`, `denialReason`, `appealAvailable`.
- Return claim `PreviewResult.details` with the bounded indemnity and coinsurance factor; because insurance is not dry-run capable, either enable dry-run for the claim tool or render an estimate from a read-only projection.
- Hide or annotate the Preview button in `action-dialog.tsx` when `acceptsDryRun` is false instead of showing a failing action.
- Project `get_non_crop_insurance` into `TurnContext`; keep writes on the turn route.

## Accessibility

- Keyboard path: Insurance cabinet -> policy -> claim wizard -> confirm.
- Coverage uses a bar with numbers and a text sentence, not colour alone.
- Dates are written out; deadlines are announced in words as well as numbers.
- Forms keep labels above inputs and errors next to fields; reduced motion disables the adjuster animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The coinsurance rule is explained with the expected payout fraction before a loss.
- [ ] The 30-day notice deadline is visible from the damage event onward.
- [ ] The payout is bounded by the event, never by a player-entered loss amount.
- [ ] A duplicate claim is refused and the existing claim is shown.
- [ ] A late or denied claim is explained with the next available action.

## Core dependencies (out of scope)

- The coinsurance requirement, penalty formula, notice window and payout math are engine calibration.
- Event magnitude pricing comes from the event system.
- Policy encoding/decoding and premium rates are engine rules.
- Night posting of the indemnity is a finance-system behaviour.
