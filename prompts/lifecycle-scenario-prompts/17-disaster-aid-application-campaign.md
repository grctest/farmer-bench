# Prompt: The disaster-aid application campaign farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle: a disaster event hits, the farmer files the aid documents, confirms eligibility and loss day, and pursues the claim without double-dipping with insurance**. The purpose is to find out whether the disaster-aid application arc works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Programs` and `#Insolvency and support` — aid kinds, filing, eligibility and payment.
- `lat.md/information-programs.md#Insurance` — the interaction and no-double-recovery rule.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — how aid settles and what it may offset.
- `lat.md/land-water.md#Parcels and ownership` — the acreage base an aid claim must match.

From these documents first, understand which events trigger aid, what documents are required, how the per-event cap works, and why an insurance payment should reduce the aid rather than stack with it.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer after a qualifying disaster. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Suffer a flood/drought-type event, file the required documents before the deadline, check the aid status, submit the claim with the correct loss day and acres, and verify the amount after insurance. Also attempt a second claim on the same event and a claim without documents to see the refusal paths.

## 3. Trace the multi-week operational loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real filing/payment/gate effect, not a notice-only result):

1. **Orientation** — do `get_disaster_aid_status` and observations show the active event, required documents, eligibility window and next enabling tool?
2. **Event linkage** — does the aid status only expose events with filed documents whose window covers the recorded loss day?
3. **Document filing** — does `file_disaster_aid_documents` record each required document, and is a claim refused until the set is complete?
4. **Acres and loss day** — does `claim_disaster_aid` match the filed acreage and lock the paid filing's loss day against later edits?
5. **Eligibility and cap** — does the claim price from the event and acres, and is the per-event cap enforced?
6. **Insurance interaction** — does a paid insurance indemnity reduce the aid so there is no double recovery?
7. **Idempotency** — does a repeated claim for the same event/year either refuse or no-op without paying twice?
8. **Deadline** — does a late filing or late claim get a clear refusal rather than a free payment?
9. **Ledger/NAV** — does the payment post once to the correct accounts and appear in cash/NAV?
10. **Evidence** — does a fixed-seed disaster claim show the document → claim → payment/cap path reconciling, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the aid helpers are wired and enforce the caps/dedup. Specifically verify:

- `src/farmbench/engine/disaster-aid.ts#disasterAidStatus`, `#evaluateDisasterAid`, `#aidRequiredDocuments`, `#recordAidFiling`, `#disasterAidDedupeKey`, `#disasterRecoveryCapCents`, `#insuredRecoveryCentsForEvent`
- `src/farmbench/tools/registry/disaster-aid.ts` — `claim_disaster_aid`
- `src/farmbench/tools/registry/logistics.ts` — `file_disaster_aid_documents`
- `src/farmbench/tools/registry/quotes.ts` — `get_disaster_aid_status`
- `src/farmbench/engine/events.ts` — active disaster events and eligibility windows
- Confirm a claim is rejected for a missing document, mismatched acres, a non-qualifying event or an insured recovery; and that the event cap is derived from the published rates.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the disaster-aid application and settlement arc. Do not audit unrelated program mechanics beyond the interaction with insurance. Do not weaken an eligibility or cap gate; report the gap instead. Expected refusals (missing documents, late, duplicate) are successful outcomes; a double payment is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/disaster-aid-application-campaign/` under `prompt_results/`. Within it create markdown documents mapping each stage of the aid arc, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed aid exercise showing the observed result.
