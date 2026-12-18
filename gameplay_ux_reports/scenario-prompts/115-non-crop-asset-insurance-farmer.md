# Non-crop asset insurance farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/115-non-crop-asset-insurance-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Finance desk already publishes a policy table with premium, deductible, claim status and an indemnity field (`src/_astro/src/components/game/finance-desk.tsx:989-1081`, `:2072-2090`) and opens a three-step "Guided claim" wizard whose preview warns about lapsed status, deadlines, insured acres and missing evidence (`src/_astro/src/components/game/insurance-claim-wizard.tsx:78-113`, `src/_astro/src/game/insurance-plan.ts:183-222`). The wizard is honest that "the engine prices any indemnity" (`:101`). What is missing is almost all of the fine print the prompt asks players to read *before* the storm: no coinsurance line, no worked loss example, no coverage-limit picker from a catalog band, no inspection scheduling surface, no notice deadline from a recorded loss date, no claim receipt stage and no multi-year history. The policy is parsed out of generic records rather than a typed slice.

## What the prompt asks for

- Choose coverage from the catalog: coverage limit, premium, deductible and coinsurance requirement, never a rate typed by the player.
- Keep it in force: premium due day, inspection status and the moment a policy lapses.
- Understand a loss: damage, notice deadline and likely payout.
- File one honest claim with underinsurance applied, itemized line by line.
- Learn the hard rules: a lapsed year pays nothing and a second claim on the same loss is refused.
- Plan the next year from premium paid versus indemnity received versus uncovered losses.
- An Insurance card on Finance and an Asset insurance screen with Policy, Assets, Claim and History tabs, plus inbox notice, suggestion card and journal lines.
- A buy/renew preview with premium, due day, deductible, coinsurance and a worked loss example and cash before → after.
- A claim preview and receipt sharing one line order (loss value, deductible, coinsurance share, indemnity, net) with "will settle tonight" until Night posting.
- Pickers for policies and assets showing human names with values, not typed ids; evidence date defaulted to the recorded loss date.
- Warnings for premium due soon, inspection outstanding, claim deadline, underinsurance and lapse; no hidden deductible, denial reason or estimate-as-settled.
- 360 px single-column tabs, 44 px targets, axe-clean, 8th-grade explanations of premium, deductible, coinsurance and indemnity.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through generic records, a wizard or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy card: coverage, premium, deductible | partial | partial | no | Selected policy rows and table columns (`src/_astro/src/components/game/finance-desk.tsx:989-1015`, `:2072-2080`) |
| Coinsurance requirement | no | no | no | No coinsurance field in plan or wire; `insurancePlan` lists only Coverage/Deductible/Premium (`src/_astro/src/game/insurance-plan.ts:172-179`) |
| Coverage limit picker from catalog band | no | partial | no | Policy choices come from generic records (`src/_astro/src/game/insurance-plan.ts:68`), not a catalog-band control |
| Premium due day and lapse state | partial | partial | no | Deadline keys produce warnings and status tones (`src/_astro/src/game/insurance-plan.ts:42`, `:183-196`); copy at `src/_astro/src/game/language.ts:665-670` |
| Inspection scheduling | no | partial | no | No inspection action is exposed by the wizard; generic `INSPECTION_DEFECT` copy only (`src/_astro/src/game/language.ts:203`) |
| Claim dialog with steps | yes | partial | no | Three steps Policy/Incident/Review (`src/_astro/src/components/game/insurance-claim-wizard.tsx:78-83`) |
| Claim preview warning set | yes | no | no | Lapse, deadline, insured acres and evidence warnings (`src/_astro/src/game/insurance-plan.ts:183-208`) |
| Notice deadline from recorded loss date | no | no | no | The wizard has an acres/note free-text field, no evidence date picker (`src/_astro/src/components/game/insurance-claim-wizard.tsx:36-37`) |
| Itemized deductible + coinsurance + net | no | no | no | Indemnity is one "estimate" line (`src/_astro/src/game/insurance-plan.ts:209-222`) |
| Claim receipt stage | no | no | no | The wizard opens a generic form and closes (`src/_astro/src/components/game/insurance-claim-wizard.tsx:59-73`); receipts are generic (`src/_astro/src/components/game/action-dialog.tsx:1043-1082`) |
| Dedicated Assets / History tabs | no | no | no | Finance desk has policy rows, not an Asset insurance screen with History |
| Second-claim refusal / lapse denial | partial | no | no | Plain-language denial copy exists (`src/_astro/src/game/language.ts:108`, `:663-666`) but no denial card with dates |
| Estimate labelled as estimate | yes | no | no | "estimate at adjuster review" / "· estimate" (`src/_astro/src/game/insurance-plan.ts:211-221`) |
| Empty / honest state | partial | no | no | "No advisor terms published"-style honesty is used across desks; the claim wizard shows a muted estimate when no figure is published |

## Gaps

- No typed policy slice: policies come from `context.records` parsed by `policyChoices` (`src/_astro/src/game/insurance-plan.ts:68`), and the wire has no policy/asset/claim interface (`src/_elysia/app/src/protocol.ts:4723-4787`).
- The preview's "Policy" line prints `policy.id` directly (`src/_astro/src/game/insurance-plan.ts:161`), a raw id on a player surface; the prompt requires human names with values.
- No coinsurance anywhere in the preview or the record parser (`src/_astro/src/game/insurance-plan.ts:172-179`), so the underinsurance share cannot be shown before or after a claim.
- No worked loss example at purchase: buying/renewing is a generic tool form with no premium/due-day/cash block.
- No inspection scheduling control; the wizard only warns about status and deadlines (`src/_astro/src/game/insurance-plan.ts:183-196`).
- The claim wizard collects acres and free-text note only (`src/_astro/src/components/game/insurance-claim-wizard.tsx:36-37`, `:59-71`); there is no loss date, evidence date picker or per-document checklist.
- The claim has no receipt stage: confirm calls `onOpenAction` then `onClose` (`src/_astro/src/components/game/insurance-claim-wizard.tsx:71-72`), unlike the shared action dialog's step→preview→receipt flow (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-555`).
- No "will settle tonight" state between filing and Night posting; the claim row shows a status word only (`src/_astro/src/components/game/finance-desk.tsx:1013-1015`).
- No multi-year History tab separating premiums, indemnities and uncovered losses.
- Deductible, coinsurance and indemnity are not itemized in the same order in a preview and a receipt, so the player cannot compare them line by line.

## Proposed UX

- Reuse the **Finance desk** as the Insurance card, and open an **Asset insurance screen** with Policy, Assets, Claim and History tabs implemented with the existing `workspace-tabs.tsx` pattern; no new desk beyond the one the prompt requires.
- **Policy tab**: an always-visible header with status (active/pending inspection/lapsed, each icon + word), next premium due day, covered value and deductible. The Policy card shows coverage limit, premium, deductible, coinsurance percentage, inspection chip and due date from catalog/policy only. A `Buy/Renew` action opens the shared action dialog with a preview showing premium, due day, deductible, coinsurance, a worked example ("a $40,000 shed lost → you pay the $4,000 deductible and 20% of the rest") and cash before → after.
- **Assets tab**: buildings and machinery as pickers with values beside their names, insured status and which policy limit they draw on. Add an `Schedule inspection` action from the policy card; a pending chip stays until the engine clears it.
- **Claim tab**: keep the three-step wizard but add a loss/evidence date picker defaulted to the recorded loss date, a per-document picker list and a preview whose line order (loss value, deductible, coinsurance share, estimated indemnity, net) exactly matches the eventual receipt. Every figure is labelled estimate until Night posting.
- **In-dialog receipt**: after confirm, stay on a receipt stage with stamp, itemized lines, "will settle tonight" and `File another` / `View the policy` (reuse `ReceiptStage` and `ReceiptSeal`, `src/_astro/src/components/game/action-dialog.tsx:1043-1082`).
- **History tab**: premiums paid, indemnities received and uncovered losses by year, with "not published" where the engine omits a value.
- **Denial card**: lapse and late-notice denials cite both dates and the notice rule and carry `Renew` / `Schedule inspection` actions. A second claim on the same loss links to the settled receipt.
- **Suggestions/inbox**: "Premium due in 5 days - renew to keep coverage" and an inbox notice when an asset is damaged. Reuse Records for the policy history and the journal for every posting.

## Data and server needs

- Add typed `InsurancePolicyView`, `InsuredAssetView`, `AssetLossView` and `ClaimReceiptView` to `DeskViews` (`src/_elysia/app/src/protocol.ts:2735-2839`): status, coverage limit, premium, due day, deductible, coinsurance requirement, inspection state, covered assets and values, loss date, notice deadline, claim status, estimate and settled indemnity.
- Publish the worked-loss inputs (limit, deductible, coinsurance rate) so the UI can show the example without recomputing a rate; if the engine does not publish them, show "not published", never a UI estimate.
- Publish the notice deadline from the engine's recorded loss date; the UI must never derive it from a typed date.
- Publish claim status transitions (draft → filed → held → denied → paid) and a "will settle tonight" flag until the Night posting lands.
- Publish denial reasons with both dates and the notice rule, plus a `secondClaim` refusal linked to the settled receipt.
- Publish a bounded multi-year history: premiums, indemnities and uncovered losses by year.
- Redaction: policies and assets are the farm's own; no hidden adjuster data or internal ids on player surfaces. Professional-lien or insurer-sensitive fields stay engine-owned.

## Accessibility

- Full keyboard path: Finance desk → Insurance card → tabs → dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264`, `:313-315`).
- No colour-only status: active, pending, lapsed and denied each carry an icon and a word; the warning tones in `insurancePlan` are supplementary (`src/_astro/src/game/insurance-plan.ts:165-170`).
- Money always with a currency symbol and tabular figures; the receipt reads as plain text as well as a table.
- The payout preview and receipt share one line order and the same labels, so they can be compared line by line.
- Reduced motion removes the indemnity count-up; the final value is always shown (`src/_astro/src/styles/global.css:216-217`).
- 8th-grade copy: premium, deductible, coinsurance and indemnity are explained on first use through the glossary.
- At 360 px the four tabs stack in one column with the header wrapping to labelled rows; every tab and footer action is a 44 px target and each tab is axe-clean, with the policy card's accessible name matching its visible status word.

## Player mental model and learnability

- **Prerequisites:** insurance trades a certain premium for an uncertain payout; a deductible is the first loss carried; underinsuring reduces the payout; a policy can lapse.
- **Likely misconception:** "insured means fully covered." Deductible, coinsurance, limits and exclusions decide the payout; the loss preview must show the gap between loss and indemnity.
- **First success:** buying the first policy and seeing covered value and due day on the header.
- **Teaching order:** policy → inspection → loss → claim → the late-notice and lapse denial paths.
- **Safe practice:** practice mode; claims and purchases are previewed; a policy purchase shows the premium and worked example before confirm.

## Usability risks

- **The payout is assumed to equal the loss** - prevention: preview shows deductible and coinsurance as separate lines; recovery: the receipt repeats them (`src/_astro/src/game/insurance-plan.ts:172-179`).
- **A lapse is discovered only at claim time** - prevention: due-day countdown and inbox notice; recovery: renew from the denial card (`src/_astro/src/game/language.ts:665-670`).
- **The inspection is assumed complete** - prevention: a pending chip on policy and claim action; recovery: schedule the inspection.
- **Trust risk - the notice deadline is computed from a typed date** - prevention: always show it from the recorded loss date; recovery: the denial cites both dates and never asks for re-entry.
- **"File claim" is disabled with an invisible reason** - prevention: a greyed button reads "Inspection pending - schedule it first" or "Notice deadline passed day 110" on its face; recovery: the policy card carries the enabling action.
- **The estimated payout is read as the settled indemnity** - prevention: label "estimated payout - settles at Night" and mark it settled only after posting (`src/_astro/src/game/insurance-plan.ts:209-222`).

## Emotional experience and pacing

- **Before:** prudence - the quiet satisfaction of having thought ahead.
- **During:** the sober arithmetic of a loss, made calm by clear lines.
- **After:** relief when the indemnity posts; resolve when the gap is real and understood.
- **Peak and ending:** the claim receipt is the peak; the multi-year history is the ending. Remove surprise - no exclusion or lapse should be discovered for the first time in a denial.

## Juice and feedback moments

- **Policy issued** (level 2): the policy seal stamps once and the due-day chip appears; reduced motion: static seal; sound: one paper sound, opt-in.
- **Claim settles** (level 3): receipt lines settle in order and the indemnity counts to its final value; reduced motion: final numbers; sound: a low settle tone, opt-in.
- **Lapse warning** (level 1): an amber badge with days remaining; reduced motion: static badge; sound: one low note, opt-in.
- **Asset damage event** (level 2): a calm amber card naming the asset and peril; reduced motion: static card; sound: none.
- Decision surfaces stay at level 1; nothing celebratory plays over the claim preview.

## Open questions

- Should underinsurance be taught with a slider showing the payout curve, or with a worked example at purchase?
- Is the loss preview or the claim receipt the better surface for teaching coinsurance?
- How much of the policy fine print should be visible at purchase before it becomes noise?
- Can the engine publish coinsurance and inspection state, or must the UI keep an honest "not published" line indefinitely?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A policy shows coverage, premium, deductible, coinsurance, due day and inspection status.
- [ ] The loss preview itemizes deductible, coinsurance and net payout before a claim is filed.
- [ ] The notice deadline is shown from the recorded loss date, and a late claim is denied with both dates.
- [ ] A lapsed year denies the claim and explains how to renew; a second claim links to the settled receipt.
- [ ] The indemnity appears exactly once in cash and NAV, with a receipt.
- [ ] The history separates premiums, indemnities and uncovered losses.
- [ ] No raw tool name, JSON or policy/asset id appears on a player surface; pickers show human names with values.
- [ ] Coverage limit and deductible are bounded, unit-labelled ($) and defaulted; the evidence date is defaulted to the recorded loss date.
- [ ] The preview and receipt share one line order and every payout stays labelled estimate until Night settlement.
- [ ] The claim dialog ends in an in-dialog receipt and the screen is axe-clean at 360 px with no horizontal overflow.
- [ ] A test names the deductible-plus-coinsurance itemisation and the late-claim denial citing both dates.

## Core dependencies (out of scope)

- Premium, deductible, coinsurance and payout math are engine authority; the UI never recomputes a rate.
- Peril damage to assets and the Night settlement of an indemnity are engine events.
- The policy catalog and asset values are catalog truth.
- Inspection gating, notice deadlines and claim-status transitions are engine-owned; where no action is exposed the card shows a pending state.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
