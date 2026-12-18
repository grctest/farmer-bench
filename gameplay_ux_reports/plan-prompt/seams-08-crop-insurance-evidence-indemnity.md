# Crop insurance evidence to indemnity chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-08-crop-insurance-evidence-indemnity.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — policy data is visible, the claim process is not.** The Finance desk publishes a policy drawer with APH, coverage, premium, deductible, expiry, claim status, an indemnity line explicitly labelled "estimate" and appeal days left (`src/_astro/src/game/finance-plan.ts:513-560`; `src/_astro/src/components/game/finance-desk.tsx:1017-1090`), and the Integrity desk names "Insurance evidence → indemnity" as a chain with an APH & indemnity table (`src/_astro/src/components/game/integrity-desk.tsx:77-79`, `:1543-1612`). A "Guided claim" wizard walks policy → incident → review and previews policy fields (`src/_astro/src/components/game/insurance-claim-wizard.tsx:19-202`; `src/_astro/src/game/insurance-plan.ts:155-234`). But the workflow the prompt asks for is absent: no 72-hour notice countdown on a loss banner, no document checklist with received/missing/rejected states, no readiness meter or specific denial card, no appeal panel with a 60-day window, no day-365 settlement receipt, and no prevented-planting/crop-loss dedupe visible to the player. A notable current risk: the wizard's action filter `/insur|claim|adjust|file|apprais/i` can match `claim_non_crop_loss`, `claim_prevented_planting` or `enroll_insurance` (`src/_astro/src/game/action-catalog.ts:1347-1365`) — none is a crop-loss notice — so "Guided claim" may open the wrong form.

## What the prompt asks for

- Policy as authority: APH, coverage, premium and crop from the policy card, never typed in the claim.
- Claim workflow: 72-hour notice, adjuster hold, filed documents, readiness, denial reasons, day-365 settlement.
- Readiness checklist with each document's status and an exact denial reason when something is missing.
- One payment per event: prevented planting and crop loss share a dedupe key for the same acre-year.
- A real appeal path with a 60-day evidence window and honest outcomes.
- Cancellation/renewal honesty: a cancelled or lapsed policy cannot pay; cancelling after a claim is refused.
- Guided: Insurance card with premium due day, loss banner with countdown, claim checklist, day-365 marker.
- Manual: Records → Insurance hub, policy detail, claim wizard, prevented-planting tab, appeal panel, renewal/cancel, ledger receipt.
- AI cockpit: trace report → file → readiness → denial reason, no blind refile.
- Loop: cover → loss → report → prove → ready → settle → appeal or renew.
- Accessibility: text countdowns, tabular money/APH/coverage, checklist text statuses, focus-trapped wizard, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = carried end to end; **partial** = related surface exists but generic/incomplete; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy card with APH / coverage / premium / status | partial | yes | no | Policy drawer renders coverage, premium, deductible, expiry, claim status and APH (`src/_astro/src/game/finance-plan.ts:513-560`; `src/_astro/src/components/game/finance-desk.tsx:1017-1090`) |
| Indemnity labelled estimate, not settled | yes | yes | partial | `policyDetail.indemnityCents` is "Always an estimate: only the adjuster settles an indemnity" (`src/_astro/src/game/finance-plan.ts:526-527`); drawer label "Indemnity · estimate" (`:1076-1082`) |
| 72-hour notice window + countdown banner | no | no | no | No loss banner or notice countdown in the frontend; `insurancePlan` only warns on generic deadline keys (`src/_astro/src/game/insurance-plan.ts:188-196`) |
| Claim wizard with policy / incident / review | yes | yes | partial | `InsuranceClaimWizard` steps and `PreviewPanel` (`src/_astro/src/components/game/insurance-claim-wizard.tsx:75-114`) |
| Cause picker from a labelled list | yes | yes | no | `claimCauses` = Hail/Frost/Drought/Flood/Disease/Fire/Wind/Other as buttons (`:48-57`, `:156-167`) |
| Crop-loss claim action actually selected | no | no | no | Wizard filter matches non-crop, prevented-planting and enroll actions (`src/_astro/src/components/game/insurance-claim-wizard.tsx:17`, `:46-49`; `src/_astro/src/game/action-catalog.ts:1347-1365`) |
| Document checklist with received/missing/rejected | no | no | no | `insurancePlan` emits only "Collect evidence documents" when a policy evidence field is empty (`src/_astro/src/game/insurance-plan.ts:205-208`) |
| Readiness meter + specific denial reason | no | no | no | No readiness or denial card anywhere in the frontend |
| Prevented planting / crop-loss dedupe visible | no | no | partial | `claim_prevented_planting` exists with policyId/eventId/acres (`src/_astro/src/game/action-fields.ts:968-972`); no shared-key or refusal UI |
| Appeal panel with 60-day window | partial | no | no | `appealDaysLeft` is projected and shown in the policy drawer (`src/_astro/src/game/finance-plan.ts:528`, `:1084-1089`); no appeal form |
| Day-365 indemnity receipt with calculation | no | no | no | No settlement receipt; `ToolReceipt` is generic (`src/_astro/src/components/game/action-dialog.tsx:984-1012`) |
| Renew / cancel honesty | partial | partial | no | "Enroll insurance" action exists (`src/_astro/src/game/action-catalog.ts:1361-1365`); no cancel-after-claim refusal message |
| Chain view of evidence → indemnity | partial | partial | no | Named chain in Integrity desk and an APH & indemnity table (`src/_astro/src/components/game/integrity-desk.tsx:77-79`, `:1543-1612`) |
| Loss field picker / document-kind picker | partial | no | no | Policy picker is a record list with ids leading (`src/_astro/src/components/game/insurance-claim-wizard.tsx:126-147`); no document picker |

## Gaps

- No 72-hour loss banner or notice countdown: the 72-hour rule exists only in the prompt, not in any published view. The wizard's deadline warnings are generic `due|deadline|appeal` keys (`src/_astro/src/game/insurance-plan.ts:43`, `:188-196`).
- The guided claim can open the wrong form: its action regex matches `enroll_insurance`, `claim_non_crop_loss` and `claim_prevented_planting` before any crop-loss tool (`src/_astro/src/components/game/insurance-claim-wizard.tsx:17`, `:46-49`; `src/_astro/src/game/action-catalog.ts:1347-1365`).
- No document checklist with statuses: `insurancePlan` has only a single "Collect evidence documents" warning and no per-document rows (`src/_astro/src/game/insurance-plan.ts:205-208`).
- No readiness meter, no denial reason card and no "next enabling step" copy.
- No appeal panel: `appealDaysLeft` is displayed but there is no evidence input or outcome explanation (`src/_astro/src/components/game/finance-desk.tsx:1084-1089`).
- No day-365 settlement receipt itemizing APH × coverage × price basis, deductible and net indemnity.
- No visible dedupe between prevented planting and crop loss; the shared-key rule cannot be observed in the UI.
- No cancel-after-claim refusal message; a cancelled or lapsed policy shows a warning string only (`src/_astro/src/game/insurance-plan.ts:183-187`).
- Acres are a free number input (`min={0}`) with no bound against insured acres enforced in the UI beyond a warning (`src/_astro/src/components/game/insurance-claim-wizard.tsx:169-184`; `src/_astro/src/game/insurance-plan.ts:197-204`).
- AI cockpit shows rejection flags on tool calls but cannot show the denial reason the model read (`src/_astro/src/components/game/decision-trace-panel.tsx:142-160`).

## Proposed UX

Reuse **Finance → Insurance** via the existing Finance desk, the shared **InsuranceClaimWizard** (`ChoreWizard`), the **Integrity desk** chain, the shared **action dialog** for report/appeal/settlement receipts, the **plan queue** for "report → file documents → check readiness" and the **AI cockpit** for traces. No new desk.

- **Policy card:** crop, APH, coverage level, premium, premium due day, status chip (active / cancelled / lapsed), coverage start and "claims this year", using `StatusCard` and `BasisChip` (`src/_astro/src/components/common/game-ui.tsx:624`, `:1161`).
- **Loss banner:** event kind, field, day, a text countdown "2 days left to report" and a "Report loss" button; if it cannot be filed, the disabled state explains why. Fix the wizard action filter to select the crop-loss notice explicitly, never `enroll_insurance`.
- **Claim page:** status ribbon as a text list (notice filed → adjuster hold → documents → ready → settled) with dates; a document checklist with received / missing / rejected rows; a readiness meter with text; a denial reason card that always names the next enabling step ("Upload the adjuster's report to continue"); and an amount preview labelled "estimated, settled at year end".
- **Prevented-planting tab:** eligible acres, acreage-report requirement, a shared-event warning and a combined "recovery so far" figure. A second PP attempt shows the dedupe refusal with the shared key in a Details disclosure.
- **Appeal panel:** denial notice, days left in the 60-day window, an evidence picker from the required list, and the possible outcomes explained before submit.
- **Indemnity calendar / receipt:** a day-365 marker with paid/pending and a receipt showing APH × coverage × price basis, deductible and net indemnity, one ledger line and a NAV delta (`src/_astro/src/components/game/action-dialog.tsx:984-1012`).
- **Renew/cancel:** cancel control explains the refusal rule once a claim is filed; a lapsed policy card states the coverage dates and "no indemnity can be paid".
- **AI cockpit:** a claim trace showing report, document filings, readiness checks and the denial reason the model read, with a second prevented-planting attempt shown as a dedupe refusal (`src/_astro/src/game/decision-trace.ts:175-248`).

## Data and server needs

- Project a crop-loss notice tool and its 72-hour window, field picker (insured fields only), event kind and notice day.
- Project per-document status (received / missing / rejected), source and why it matters; project readiness and a specific denial reason with the next enabling action.
- Project a shared per-event dedupe key for prevented planting and crop loss, and refuse a second payment with a visible reason.
- Project appeal window dates, evidence requirements and possible outcomes; project renewal/cancel state and the after-claim refusal.
- Project the day-365 settlement receipt with APH, coverage, price basis, deductible, net indemnity, ledger link and NAV delta.
- Redaction/privacy: policy and claim ids are farm records; name claims by field and event on visible surfaces, keep ids in disclosures, and do not expose operator identity in the cockpit trace.

## Accessibility

- Countdowns are text plus days ("2 days left to report"); money, APH and coverage use tabular figures with units.
- Readiness is a checklist with text statuses, not a colour-only meter; the claim ribbon is a text list of steps with dates.
- Documents are keyboard operable and announce their status; document rows' accessible names include the status ("Adjuster's report, missing").
- Wizard keyboard path: policy → incident → review; Escape closes with a discard guard and focus returns to the claim page (`src/_astro/src/components/game/action-dialog.tsx:264-275`).
- At 360 px the readiness checklist and policy card wrap without horizontal overflow and every target is 44 px; axe-clean on the claim page and appeal panel.
- Reduced motion stops countdown pulses while numbers remain (`src/_astro/src/styles/global.css:216`).

## Player mental model and learnability

- **Prerequisites:** the student knows a policy has a premium and that a crop loss can be claimed.
- **Likely misconception:** a claim pays immediately or can be typed in. The policy card is the authority and indemnity settles at day 365.
- **First success:** report a loss inside 72 hours and watch one document fill the readiness checklist.
- **Teaching order:** policy → notice window → documents → readiness → settlement → appeal.
- **Safe practice:** read the policy and notice window before any loss; treat the claim preview as "estimated, settled at year end".

## Usability risks

- **Filing late** — prevention: 72-hour countdown on the loss banner; recovery: late-notice message and appeal option if a denial is recorded.
- **Missing one document** — prevention: readiness checklist names each document; recovery: denial card names the enabling action.
- **Double-claiming PP and crop loss** — prevention: shared-event warning; recovery: dedupe refusal links to the existing claim.
- **Cancelling after a claim** — prevention: cancel control explains the rule; recovery: policy card shows why it is refused.
- **Trust risk — the claim preview read as the settled indemnity.** Prevention: label "estimated, settled at year end" as `policyDetail` already does (`src/_astro/src/game/finance-plan.ts:526-527`); recovery: day-365 receipt shows the calculation and net.
- **Disabled option with invisible reason.** Prevention: Report-loss disabled state names the reason (no active event, policy not active); recovery: next valid action linked.

## Emotional experience and pacing

- **Before:** reassurance — "I'm insured" — then the shock of the loss.
- **During:** urgency for 72 hours, then patient paperwork.
- **After:** relief at readiness, a long wait, and an honest denial if it comes.
- **Peak and ending:** the indemnity posting on day 365 is the peak; the renewal decision is the ending.
- **Feeling to remove:** being trapped by a denial with no path forward.

## Juice and feedback moments

- **Loss banner** (level 2): banner appears with countdown; reduced motion: instant card; sound: alert, opt-in.
- **Readiness meter fills** (level 2): each filed document ticks; reduced motion: checklist text updates; sound: check click, opt-in.
- **Indemnity posts** (level 3): receipt shows the calculation summary and ledger line; reduced motion: final values; sound: cash, opt-in.
- **Denial** (level 1): calm card with reason and appeal window; reduced motion: same; sound: none.

## Open questions

- Is a day-365 settlement too far away to feel like a payoff within one season?
- Should prevented planting be a tab on the claim or its own claim flow?
- What makes an appeal feel fair instead of like a second gamble?

## Acceptance criteria

- [ ] A student can report a loss, file documents and see readiness without JSON or a tool name.
- [ ] APH, coverage and premium come from the policy, not entered in the claim.
- [ ] The 72-hour window and day-365 settlement are visible at the right moments.
- [ ] A missing document produces a specific denial and an enabling action.
- [ ] Prevented planting and crop loss cannot double-pay the same event.
- [ ] Exactly one indemnity posts, survives the year boundary and appears in NAV.
- [ ] The appeal path shows its deadline and possible outcomes; a cancelled/lapsed policy cannot pay.
- [ ] No tool name, JSON or claim id appears; the claim is named by field and event.
- [ ] The claim amount is labelled estimate until the receipt; a missing value is not zero.
- [ ] The loss field is a picker of insured fields and the document kind is a picker of the required list.
- [ ] Readiness, countdown and appeal deadline are visible before each commit.
- [ ] At 360 px there is no overflow, targets are 44 px, axe is clean, and a test names the dedupe behaviour.

## Core dependencies (out of scope)

- APH, coverage, premium, price basis, indemnity math, settlement day, dedupe keys and appeal outcomes are engine-owned; the UI displays them and never computes an authoritative payout.
- Weather/crop-loss events come from the environmental and crop systems; acreage reports from the FSA filing system.
- Non-crop insurance lines are separate entities; this report covers the crop policy chain only.
- A crop-loss notice action, a per-document/appeal field contract and a published dedupe state — the current catalog exposes only non-crop, prevented-planting and enroll actions (`src/_astro/src/game/action-catalog.ts:1347-1365`), so the guided wizard cannot reliably open a crop claim.
