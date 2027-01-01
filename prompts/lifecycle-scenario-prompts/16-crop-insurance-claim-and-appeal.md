# Prompt: The crop-insurance claim and appeal farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle: a crop loss occurs, the farmer files the notice in time, works through adjuster and documents, and if denied, appeals within the window**. The purpose is to find out whether the full claim → decision → appeal arc works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Insurance` — policy, notice window, adjuster hold, indemnity, prevented planting and appeal.
- `lat.md/finance.md#Ledger` and `lat.md/finance-night.md#Insurance and payroll` — how a claim and premium settle.
- `lat.md/land-water.md#Crop history and rotation` — APH/yield-history inputs to the claim.
- `lat.md/error-model.md#Tool result codes` — the claim result codes (`CLAIM_LATE`, `INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_BLOCKED`).
- `lat.md/compliance-trade.md#Documents and label constraints` — the documents a claim needs.

From these documents first, understand the notice window, what proof is required, how an adjuster/denial is recorded, and what an appeal can restore.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer with crop insurance facing a loss. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Enrol a policy, suffer a real loss event, file the notice within the 72-hour window, complete the documents and settlement, then take a denial through the 60-day appeal path. Also test the prevented-planting path and a late notice to see the refusal code.

## 3. Trace the multi-week operational loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real claim/cash/gate effect, not a notice-only result):

1. **Orientation** — does `get_insurance_status` expose the policy, coverage window, deadlines, APH and next enabling tool?
2. **Policy enrolment** — does `enroll_insurance` derive APH, price, premium, subsidy and RMA deadlines from the catalog, and is the coverage start day bound to the policy?
3. **Loss event** — does a qualifying loss (weather/disease/failure) create a real claimable event tied to the field and day?
4. **72-hour notice** — does `report_crop_loss` require the notice inside the window, accept only a real loss, and record a provisional adjuster hold?
5. **Documents / adjuster** — does the claim require the right documents and does `cropClaimReadiness` block settlement until they are complete?
6. **Settlement** — does year-end/Night settlement pay the indemnity once at the policy terms, and does it reconcile to ledger and NAV?
7. **Prevented planting** — does `claim_prevented_planting` require a real policy, event and filed acreage report, and use the published per-crop factor?
8. **Denial** — how does a denial get recorded, and can the agent see its notice and evidence requirements?
9. **Appeal** — does `appeal_insurance_denial` enforce the 60-day window and document evidence, and does it restore only the recorded denied indemnity once?
10. **Evidence** — does a fixed-seed claim arc produce deductible/indemnity/exceptions that reconcile, or is the claim path cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the claim and appeal helpers are wired and cannot be forged. Specifically verify:

- `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`, `#cropPolicyCoversDay`, `#policyDeadlineDay`, `#reportCropLossNotice`, `#cropClaimReadiness`, `#indemnityCents`, `#preventedPlantingCents`, `#insuranceAppealDecision`
- `src/farmbench/tools/registry/insurance.ts` — `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `renew_non_crop_policy`
- `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet`, `#claimPayoutCents`, `#coinsurancePayoutCents`, `#underwriterInspection`, `#renewalPremiumCents`
- `src/farmbench/engine/finance/insurance-night.ts` — billing and year-end claim settlement
- Confirm caller-supplied amounts/dates/evidence cannot override the engine and that a claim cannot be paid twice.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the policy, notice, claim, settlement and appeal arc. Do not audit unrelated crop economics beyond what a claim touches. Do not weaken a notice or evidence gate; report the gap instead. Expected rejections (late notice, missing document, denied appeal) are successful outcomes; a free payout is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/crop-insurance-claim-and-appeal/` under `prompt_results/`. Within it create markdown documents mapping each stage of the claim arc, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed claim exercise showing the observed result.
