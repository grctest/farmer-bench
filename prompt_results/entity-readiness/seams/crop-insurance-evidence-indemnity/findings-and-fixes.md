# Findings and fixes: crop insurance evidence → indemnity

Evidence: **source-verified** (current source, static). No runtime probe, no tests. Prior-audit text is **historical** only.

Severity order: Critical, High, Medium, Low. Current tally: 0 Critical, 2 High, 0 Medium, 4 Low.

---

## F-01 (High) — PP and crop loss share no claim identity; PP acres stay in the indemnity base and fraud test

- **Where:** `src/farmbench/engine/finance/insurance-night.ts:202-217` (planted-acre base), `:241-308` (fraud test), `:317` and `:418-444` (indemnity and posting); `src/farmbench/engine/insurance-engine.ts:371-404` (`indemnityCentsFromPolicy`); `src/farmbench/engine/insurance-engine.ts:654-800` (`settleDuePreventedPlanting`, including the `pp_paid:`/`pp_claimed:` markers at `:787-797`).
- **Why it matters (source-verified arithmetic):** a policy's `insuredAcres` is never reduced when acres are paid under `claim_prevented_planting`, and no `pp_` marker is read by `insuranceSettlementNight`. At day 365, `indemnityCentsFromPolicy` multiplies the per-acre shortfall by the **full** `policy.insuredAcres` (`insurance-engine.ts:398-403`), so PP acres are indemnified twice: once by the PP scheduled payment and again by the crop-loss indemnity. Worse, the fraud branch `policy.insuredAcres > plantedAcres * 1.05` (`insurance-night.ts:241`) counts only actually planted acres, so a legitimate PP-heavy year is fined 25% of premium and the planted-acre indemnity is denied outright. For 100 insured acres with 40 PP and 60 planted, `100 > 60 × 1.05` fires the fraud branch.
- **Exact fix:** (1) In `insuranceSettlementNight`, before the fraud test and before calling `indemnityCentsFromPolicy`, subtract acres already paid under a PP claim for this `policyId`/crop/year — read the persisted `preventedPlantingCumulativeKey(crop, yearIndex)` and `preventedPlantingPolicyAcresKey(policyId, yearIndex)` funds markers written by `claim_prevented_planting` (`tools/registry/insurance.ts:909-910`) — producing an `effectiveInsuredAcres`; use it in the fraud comparison and pass it to the indemnity calculation. (2) Add a shared per-policy/year claim identity (e.g. `claimIdentityKey(policyId, crop, yearIndex)`) written by both `claim_prevented_planting` and `insuranceSettlementNight`, so the crop-loss posting consumes the same key the PP posting consumed and a second payout on the same acre-year is refused with a notice. (3) Replace the `settledCents: 0` fraud branch for a year with documented PP acres with a `settledCents: 0` non-fraud denial notice so a lawful PP year is not penalized.
- **Positive regression:** a 100-acre policy with 40 PP acres, 60 planted acres and a yield shortfall passes the fraud test and receives (a) the PP payment for 40 acres and (b) one crop-loss indemnity computed on 60 acres.
- **Negative regression:** re-filing the same PP event or filing a crop-loss claim on acreage already fully PP-paid settles zero and emits a duplicate/blocked notice, not a second cash posting.

## F-02 (High) — PP settlement does not re-check policy status or coverage-void filings

- **Where:** `src/farmbench/engine/insurance-engine.ts:654-800` (`settleDuePreventedPlanting`) — it reads only `state.scheduled`, the dedupe/paid keys and `preventedPlantingAcresBlock`; contrast `src/farmbench/engine/finance/insurance-night.ts:309-316` (cancelled check) and `:326-358` (`coverageVoidForFilings`).
- **Why it matters:** `claim_prevented_planting` checks `cropPolicyCoversDay` at filing (`tools/registry/insurance.ts:761-777`) and requires a filed acreage report via `filedAcreageFor` (`:782-793`), but `filedAcreageFor` checks only presence, not timeliness (`engine/programs.ts:1101-1118`), while `coverageVoidForFilings` denies late/missing `acreage_report` **or** `insurance_sales_closing` filings (`insurance-engine.ts:1181-1200`, using `complianceFiledDay` at `compliance.ts:201-229`). A late acreage report or a missed sales-closing filing therefore lets a PP payment post even though the same policy's crop-loss indemnity is voided at day 365. The scheduled item settles the same Night it is filed (`registry/insurance.ts:890-892`), but the void condition is already persisted and is never consulted.
- **Exact fix:** in `settleDuePreventedPlanting`, resolve the policy by the item's encoded policy id (from the `PP-` item id / `claimKey`) and, before the ledger posting, gate on `cropPolicyCoversDay(policy, clock.yearIndex, ...)`/`policy.status !== 'cancelled'` and `coverageVoidForFilings(next.programsState?.applications ?? [], clock.yearIndex).voided === false`; on failure, drop the item with a `PREVENTED_PLANTING_COVERAGE_VOID` notice instead of posting cash, mirroring `insuranceSettlementNight`'s coverage-void branch.
- **Positive regression:** an active policy with timely acreage and sales-closing filings pays the PP item.
- **Negative regression:** a cancelled policy, or one whose acreage report or sales-closing filing is late/missing, drops the PP item with a coverage-void notice and posts no cash.

## F-03 (Low) — `reportCropLossNotice` still persists a caller-supplied `documentsComplete` flag

- **Where:** `src/farmbench/engine/insurance-engine.ts:1068-1114`, specifically `:1103` (`const documentsComplete = input.documentsComplete === true;`).
- **Why it matters:** the engine helper trusts a boolean argument as evidence. Currently **not reachable** through the public tool surface: the only live caller is `report_crop_loss`, which derives the value from `claimDocumentsFiledForCrop` (`tools/registry/insurance.ts:601,625`), and `cropClaimReadiness` re-reads filed state at settlement (`insurance-engine.ts:1149`; `insurance-night.ts:363`). Retained as a defense-in-depth gap.
- **Exact fix:** inside `reportCropLossNotice`, derive `documentsComplete` from `claimDocumentsFiledForCrop(state, yearIndex, policy.cropId ?? 'corn')` (pass `state` into the helper) and echo any caller `documentsComplete` key in `ignoredArgs`, so no caller can persist a completeness flag.
- **Positive regression:** with filed acreage and proof-of-loss documents, the policy's `claimDocumentsComplete` is true.
- **Negative regression:** `documentsComplete: true` supplied with no filed documents leaves `claimDocumentsComplete` false and readiness at `missing_documents`.

## F-04 (Low) — Malformed PP items fall back to item quantity with no dedupe

- **Where:** `src/farmbench/engine/insurance-engine.ts:538-554` (`preventedPlantingDedupeKey` returns `null`), `:669-675` (no paid key when dedupe key is null), `:706-710` (`dedupeKey === null ? item.quantity : ...`).
- **Why it matters:** a scheduled item of kind `prevented_planting_payment` whose id is not `PP-...` pays from its own quantity and never stamps `pp_paid:`, so a replay can pay again. Currently **not reachable** through the public tool surface: the only writer of that kind is `claim_prevented_planting`, which always builds a well-formed `PP-` id (`tools/registry/insurance.ts:838,889-902`). Retained as a defense-in-depth gap.
- **Exact fix:** in `settleDuePreventedPlanting`, when `preventedPlantingDedupeKey(item.id) === null`, drop the item with a `PREVENTED_PLANTING_CLAIM_MISSING` notice and continue (do not read `item.quantity`); the legacy quantity fallback should be removed, not defaulted.
- **Positive regression:** a well-formed `PP-<policy>-<event>-<year>-<day>` item pays once and stamps its paid key.
- **Negative regression:** an item with a malformed/missing `PP-` id settles nothing and emits a notice.

## F-05 (Low) — No work-order-bound adjuster inspection; the hold is a day stamp

- **Where:** `src/farmbench/engine/insurance-engine.ts:1005-1006,1110` (`CROP_ADJUSTER_HOLD_DAYS`, `adjusterHoldUntilDay`), `:71-94` (`INSURANCE_ADJUSTER_SERVICE`, `expectedTools`), `:1152-1157` (`adjuster_hold` readiness reason). No work-order creation exists in `report_crop_loss` (`tools/registry/insurance.ts:415-685`) or anywhere in the insurance domain.
- **Why it matters:** the prompt's "Executed" gate expects a work order to bind any required inspection. The implemented inspection is a fixed 7-day temporal hold gated by `cropClaimReadiness`, not an inspectable, schedulable task, so there is no operator work evidence for the adjuster review.
- **Exact fix:** on `report_crop_loss`, create an adjuster-inspection work order bound to the policy/claim id through the scheduler (`recordCompletedWorkOrder` path) and make `cropClaimReadiness` require its completion in addition to the day hold, with an `adjuster_inspection_pending` reason and an enabling tool in the response.
- **Positive regression:** after the inspection work order is completed, a timely, documented claim becomes `ready`.
- **Negative regression:** before the inspection work order completes, settlement blocks the claim with an explicit pending-inspection reason even if 7 days have elapsed.

## F-06 (Low) — `MISSING_DOCUMENT` from `report_crop_loss` does not name the enabling tools

- **Where:** `src/farmbench/tools/registry/insurance.ts:606-617` — the response carries `reason: 'a filed acreage report and proof-of-loss document are required'` but no `enablingTool` field; the registered code is `MISSING_DOCUMENT` (`tools/tool-codes.ts:324,787`). Contrast `tools/registry/disaster-aid.ts:36,58` where the same code carries `enablingTool: 'file_acreage_report'`.
- **Why it matters:** the prompt's "Observable and recoverable" gate asks for the next enabling tool to be disclosed. The documents are named, and other read surfaces name `file_acreage_report`, but the rejecting call itself does not tell the agent which tool files the proof-of-loss document.
- **Exact fix:** add `enablingTool` (and an `enablingTools` array) to the `MISSING_DOCUMENT` data: `['file_acreage_report', 'close_program_documents']` when acreage is missing, and `['close_program_documents']` when only the proof-of-loss document is missing, derived from `filedAcreageFor` and the `PROGRAM_DOC_FILED_PREFIX` entries already read by `claimDocumentsFiledForCrop`.
- **Positive regression:** a claim with both documents filed returns `OK` with `documentsComplete: true`.
- **Negative regression:** a claim with no filed documents returns `MISSING_DOCUMENT` naming the exact enabling tools for each missing artifact.

---

## Resolved since prior audit

Re-verified in current source; **not** reported as open. The prompt's post-remediation notes and the current symbols agree:

- **CIE-03 (resolved):** payout is computed from persisted policy/state. `indemnityCentsFromPolicy` (`src/farmbench/engine/insurance-engine.ts:371-404`) builds the amount from `state.harvestLog`, standing fields, `policy.aph`, `policy.coverageLevel` and `policy.harvestPriceCentsPerBu`/RMA harvest price; `insuranceSettlementNight` calls it at `src/farmbench/engine/finance/insurance-night.ts:317` (the prompt's older `:268` line reference has shifted). The pure `indemnityCents` helper is at `insurance-engine.ts:361-369`.
- **CIE-01/02 (resolved):** the filing tool derives evidence from filed state — `claimDocumentsFiledForCrop` (`insurance-engine.ts:1049-1065`) reads `filedAcreageFor` and `program_doc:` entries; `report_crop_loss` refuses `MISSING_DOCUMENT` (`tools/registry/insurance.ts:601-617`) and echoes caller `documentsComplete` as ignored (`:497-503`). The invariant rejects a positive `settledCents` without a covered claim (`src/farmbench/engine/state/invariants-insurance.ts:109-119`). F-03 above is a narrower defense-in-depth observation and does not reopen CIE-01/02.
- **One indemnity posts on day 365 with stamps:** `insuranceSettlementNight` is day-365 gated (`insurance-night.ts:187-189`), skips policies with `settledYear === yearIndex` (`:194-200`), stamps `settledYear`/`settledCents` (`:418-422`) and posts one `cash`/`other_income` pair (`:423-444`); NAV reads the resulting cash (`src/farmbench/engine/scoring.ts:839`).
- **Prompt-listed remaining caveats F1/F2:** re-verified and still open; reported above as F-01 and F-02. No runtime probe was performed, consistent with the prompt's note.
