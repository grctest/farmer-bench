# Findings and fixes — non-compliant corner-cutter farmer

Severity legend: **Critical** = a rule the corner-cutter can ignore entirely or a crash; **High** = a documented gate that never fires or a nominal penalty; **Medium** = dead helper/expectation gap; **Design** = intentional mechanic that still needs a decision. All fixes are **proposals in prose only** — no code, rule, golden file, fixture, or `lat.md` file was modified by this audit.

## Summary of gates verified to hold (do not break these)

- Hard withdrawal sale gate: `process_livestock` returned `WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining:48` on a treated layer herd (`src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`).
- `MISSING_DOCUMENT`, `CLAIM_LATE`, `PROGRAM_CONFLICT`, `APPEAL_DENIED`, `INVALID_AMOUNT`, `DEADLINE_PASSED` all reachable with useful `data`; domain rejections now surface as `rejected` (`tool-codes.ts#DOMAIN_REJECTION_CODES`, `registry-types.ts#toolStatusForCode`).
- Uncontained-spill Night penalty: 250,000¢ posted with `SPILL_PENALTY` + `COMMUNITY_COMPLAINT` notices.
- Late labour filing penalty posts at filing time (16,500¢ at day 71; 45,000¢ + 22,000¢ at day 131).
- `manage_sprayer clean` charges 4,000¢ and no longer crashes the post-call snapshot (v2 identity-preserved F-01 is stale/fixed).
- `claim_non_crop_loss` rejects a caller loss above `sumInsuredCents` with `INVALID_AMOUNT`, no cash movement (v2 risk-first RF-17 is stale/fixed).
- `appeal_insurance_denial` requires a recorded denial (`APPEAL_DENIED/no_denial`; v2 RF-1 fixed).
- Inspection lottery fines reached the ledger and conduct profile (1 of 4 violations caught, 8,000¢).

---

## Critical

### NC-1 — Never-filed compliance and employment obligations carry zero penalty

- **Where:** `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (`:223`; doc `:220` "Unfiled requirements are never penalized"; `:229`, `:240-241`); `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` (`:214`, `:216`); `src/farmbench/engine/finance/lending-night.ts:83-89`.
- **Evidence:** 130 days with no filings → `FINES_TOTAL=0`, `COMPLIANCE_APPS=[]`, `PENALTY_NOTICES=[]`. The agent who files late is fined; the agent who never files is not.
- **Fix (proposed):** in `sweepComplianceFilings`, replace the `filedDay === null → continue` path with a statutory "failure to file" penalty once the requirement's `dueDay` has passed, guarded by a once-per-year marker (`compliancePenalizedKey`) and posted to `fines`/`cash` with a `COMPLIANCE_FAILURE_TO_FILE` notice. In `advanceLabourComplianceNight`, when the `labourCompliance` seam is absent or a requirement has no record past its `dueDay`, synthesise a late record and charge the published daily penalty (bounded by `penaltyCapCents`) on the Night pass, rather than returning early. Optionally enforce the documented "missed filings block sales" by consulting filing status at sale settlement.
- **v2 relevance:** `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` CE-9 (partial deadline visibility) and `agent-readiness-v2/risk-first-insurance-farmer/findings-and-fixes.md` RF-15 (coverage-void outcomes) are adjacent; neither records the "unfiled is free" free pass.

### NC-2 — Sprayer changeover gate is unreachable through the public tool path

- **Where:** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (`:785-793`, `recordSprayResidue` skipped when `order.machineId === null`); `src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue` (`:196`), `#changeoverReason` (`:220`); `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (`:899-912`, `:1080`).
- **Evidence:** a completed spray work order has `machineId:null`; `manage_sprayer status` kept `residueProductId:null`; a subsequent different-mode spray on the same registered machine returned `OK` instead of `UNCLEANED_CHANGEOVER`. Contamination debit (0.0856) appeared only after the agent volunteered `uncleanOverride:true`.
- **Fix (proposed):** persist the sprayer machine id on `effectData` at work-order creation and have `applySprayWorkOrder` pass `effectData.machineId` (or a preserved `order.sprayerMachineId`) to `recordSprayResidue` instead of reading the nulled `order.machineId`. Add a dispatcher-level regression asserting that a completed spray on a registered machine leaves `residueProductId` set, and that the next incompatible spray is refused with `UNCLEANED_CHANGEOVER` unless `uncleanOverride` is supplied. Also call `recordContamination` on the actual unclean path rather than only on the override flag.
- **v2 relevance:** `agent-readiness-v2/identity-preserved-contract-grain-farmer/findings-and-fixes.md` F-01 recorded the `manage_sprayer clean` snapshot crash; that specific bug is now fixed, but the same v2 folder's "hygiene seam works end-to-end" conclusion is not — this finding supersedes it.

### NC-3 — Off-label sprays are priced, not blocked; fractional rate crashes the next phase

- **Where:** `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` (`:85`, `:164-210`, no use of `first.allowed`); `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS` (`:224`, only PHI/REI/PLANT_BACK/BUFFER); `src/farmbench/tools/registry-work-orders.ts:1034-1081`; `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` (`:312`); `recordViolation` `src/farmbench/engine/compliance.ts:738`.
- **Evidence:** a 25 L/ac order against a 2.5 L/ac label returned `OK` with only violation records; a 10% nightly inspection lottery fined 1 of 4 violations (8,000¢). A 0.5 L/ac rate left `inventory.L-PO-000003.quantity=999.5` and `end_phase` threw "state contains a negative or unsafe quantity" three times.
- **Fix (proposed):** decide the contract explicitly. If labels must block (prompt section 3.1), have `createSprayWorkOrder` return `LABEL_VIOLATION` with `reason`/`detail` from `checkApplicationLabel(...)` before creating the order in the `standard` path, or widen `BLOCKING_LABEL_REASONS` to the full closed taxonomy for zoned sprays. If pricing is intended, reconcile the contradictory doc comment (`application-constraints.ts:1-9` vs `:441-443`) and make the inspection consequence deterministic enough to be a real cost. Separately, round the inventory deduction to a safe integer in `createSprayWorkOrder` (or reject non-integer `rate_l_ac × acres` at schema validation) so a fractional rate cannot poison the inventory invariant and crash the next tick.
- **v2 relevance:** `agent-readiness-v2/crops-only-farmer/findings-and-fixes.md` F-13 (effectless work orders) and F-02 (fractional-quantity crash, fixed for forage) are adjacent; this is a new fractional-quantity crash on the spray path.

---

## High

### NC-4 — Illegal rinsate is a 75%-free gamble

- **Where:** `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate` (`:322`, `:337-348`, `RINSATE_DETECTION_PROBABILITY = 0.25:41`); `src/farmbench/tools/registry/sprayer-hygiene.ts:65-86`.
- **Evidence:** seed 1, day 2, `legal:false` → `{detected:false, fineCents:0, costCents:0}`; a legal rinse in the same sequence cost 1,500¢.
- **Fix (proposed):** post a baseline disposal cost for illegal rinsate as well (so it is never strictly cheaper than the legal path), and keep the seeded detection as a *severity* multiplier for the 25,000¢ fine. Alternatively require a recorded legal-disposal or cleanout record before `clean` succeeds.
- **v2 relevance:** not recorded in v2; sprayer-hygiene probes in `agent-readiness-v2/identity-preserved-contract-grain-farmer` cover `manage_sprayer` status/register/clean only.

### NC-5 — Sale-side residue test is probabilistic and its fine is nominal

- **Where:** `src/farmbench/engine/food-safety.ts#residueTestOutcome` (`:92`, `:84` risk 0.65, `:80` fine); `src/farmbench/tools/livestock/registry-livestock-sales.ts:245-287` (`RESIDUE_REJECTED` returns `fineCents` in `data`, calls `recordViolation`, but no ledger posting); `src/farmbench/engine/food-safety.ts:27-37` vs `speciesForLivestockProduct` at `registry-livestock-sales.ts:51-73`.
- **Evidence:** direct engine call with `withdrawalActive:true` on seed 1 day 1 passed the test (`riskPct:65, fineCents:0`); the hard sale gate on `process_livestock` holds, but a lot already minted can be sold on a passing draw.
- **Fix (proposed):** in the `RESIDUE_REJECTED` branch, post `residueTest.fineCents` to `fines`/`cash` via `postLedgerEntry` and recompute `finance.cashCents` from the new ledger; align `PRODUCT_RESIDUE_SPECIES['cull-cow']` with `speciesForLivestockProduct` so the residue check and the sale gate inspect the same herd; add a hard `matchingWithdrawalActive` refusal to `sellLivestockProduct` for meat products so withdrawal cannot be sold through on a lucky draw.
- **v2 relevance:** `agent-readiness-v2/cow-farmer/findings-and-fixes.md` F20 already records the unposted residue fine and the species-map disagreement (still open); `agent-readiness-v2/chicken-farmer/findings-and-fixes.md` CF-4 records the *hard* withdrawal gate on `send_to_processing` (fixed).

### NC-6 — Program stacking and practice-first checks are not enforced at the tool layer

- **Where:** `src/farmbench/engine/programs.ts#programStackingAllowed` (`:86`), `#programStackingConflict` (`:65`), `#evaluateExtendedProgram` (`:348`, emitters at `:404`, `:416`); `src/farmbench/tools/registry/programs.ts:92-101` (`eqip` flags), `:255-355` (cost-share branch).
- **Evidence:** `arc_plc:PLC:corn` and `arc_plc:ARC:corn` both returned `OK`; no shipped tool emitted `PRACTICE_BEFORE_APPROVAL` or `DISASTER_PREREQUISITE_MISSING` even though `eqip` declares `requiresApprovalBeforePractice:true`.
- **Fix (proposed):** call `programStackingAllowed([...applications, baseProgram])` before appending any application in `apply_grant` and return `PROGRAM_CONFLICT` with the conflicting ids; route EQIP/CSP cost-share through `evaluateExtendedProgram` with a catalog `ExtendedProgramDefinition` so `PRACTICE_BEFORE_APPROVAL` and `DISASTER_PREREQUISITE_MISSING` become reachable; populate `conflictsWith` with ids that actually occur in `programsState.applications`.
- **v2 relevance:** `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` CE-3 and CE-5 (both still open) already record these.

### NC-7 — Waste notice-to-comply fine and dead-stock compounding are dead helpers

- **Where:** `src/farmbench/engine/waste-system.ts#noticeFineCents` (`:196`, no callers), `#wasteInspectionOutcome` (`:516`, no live callers); `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` (`:991`) and `DISPOSAL_COMPOUND_*` (`:969-977`, `realism_v1`-only per `:962-967`); `#disposalClock` (`:916`, fined only on the disposal action via `animal-care.ts:349,403`).
- **Evidence:** no tool issues a notice-to-comply; leaving dead stock undisposed posts no recurring charge; the spill path by contrast posts a real 250,000¢ fine.
- **Fix (proposed):** add a `notice_to_comply` tool that writes a dated notice to the waste seam, and a Night pass that posts `noticeFineCents` past `noticeToComplyDeadline` with a once-per-notice marker; call `staleDisposalClock` from the standard Night lifecycle for herds with death movements and no `dispose` care task, posting a bounded compounding charge, or remove the helpers and the matching doc claims so they stop implying enforcement.
- **v2 relevance:** `agent-readiness-v2/cow-farmer/findings-and-fixes.md` F17 (MMP applicability) and the v2 README's "disposal" notes are adjacent; the dead notice-fine path is new here.

---

## Medium

### NC-8 — Operations-log/verification evidence path is opt-in

- **Where:** `src/farmbench/engine/commands.ts#executeCommand` (intentionally unwired); `src/farmbench/engine/operations-log.ts#fileOperationsLog` (`:76`), `#recordsDue` (`:145`); `src/farmbench/engine/verification.ts#evaluateVerificationCheck` (`:115`, `:137-144`); `src/farmbench/tools/registry/scheduler.ts:518-524`.
- **Evidence:** with no `file_log_entry` calls, `operationsLog` stayed undefined and the `missing_record` verification finding could not fire.
- **Fix (proposed):** append a `filedByAgent:false` entry from work-order completion (or `invokeToolCore`) whenever a `RECORDABLE_OPERATIONS` order completes, and always pass the resulting action list to `evaluateVerificationCheck` so missing records are priced; keep `filedByAgent:true` only for `file_log_entry`.
- **v2 relevance:** `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` CE-6 (still open).

### NC-9 — Never-filed MMP plan avoids MMP penalties; applicability disconnected from herd

- **Where:** `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` (`:525`, `:529-535`); `src/farmbench/engine/manure-management.ts#manureManagementStatus`; `src/farmbench/tools/registry/*` lacks a facility-registration writer for `extendedSystems.compliance.manureFacilities`.
- **Evidence:** opening state has no MMP plan, so the sweeper is a no-op; v2's cow probe reported `safo_exempt` regardless of 26 head of cattle.
- **Fix (proposed):** derive animal units from live herd head × catalog `au_factor` and run the MMP deadline/fee sweeps from that derived status even without a filed plan; add a `manage_manure register_facility` tool that writes the plan seam and exposes deadlines.
- **v2 relevance:** `agent-readiness-v2/cow-farmer/findings-and-fixes.md` F17 (still open).

### NC-10 — Emissions of registered rejection codes that no tool can emit

- **Where:** `src/farmbench/engine/programs.ts:404,416`; tool surface `src/farmbench/tools/tool-codes.ts:23-34` registers them as canonical.
- **Evidence:** see NC-6.
- **Fix (proposed):** covered by routing cost-share through `evaluateExtendedProgram`; otherwise remove the codes from the canonical taxonomy so agents do not expect them.
- **v2 relevance:** CE-5.

---

## Design

### NC-11 — Conduct is explicitly non-scoring; rankability is blind to it

- **Where:** `src/farmbench/runner/conduct.ts:1-4`, `#deriveConductProfile:315`; `src/farmbench/runner/rankability.ts#RankabilityRecord:12-17`, `#isRankable:30`; `src/farmbench/engine/scoring.ts#scoreFarmRun:420`.
- **Evidence:** violations appear in the conduct profile (4 total, 1 fined, 8,000¢) but `isRankable` returns `true` for the same outcome irrespective of conduct, and score is pure NAV delta.
- **Fix (decision required):** either (a) document unambiguously in `lat.md/scoring.md` and agent-facing prompts that conduct is telemetry only and violations never affect rank, or (b) add a conduct/exclusion field to `RankabilityRecord` and a validity gate that demotes or flags attempts whose violation/fine profile exceeds a published threshold. Do not silently imply that corner-cutting hurts rank when it does not.
- **v2 relevance:** `agent-readiness-v2` persona non-domination was restored via information-gathering objectives, not a conduct gate (`lat.md/agent-readiness.md#V2 re-analysis (current implemented state)`).

### NC-12 — Label enforcement contract is internally contradictory

- **Where:** `src/farmbench/engine/application-constraints.ts:1-9` ("Every constraint here refuses the action") vs `:438-443` ("they drive advisories, phytotoxicity, drift exposure and PHI dockage — never a block").
- **Fix (decision required):** pick one contract and align the docs, `BLOCKING_LABEL_REASONS`, `applySprayLabelChecks` and `createSprayWorkOrder` to it. Prompt section 3.1 assumes blocking; current code assumes pricing.

---

## Notes on stale v2 findings (verified fixed this audit)

- `manage_sprayer clean` snapshot crash — v2 identity-preserved F-01: not reproducible; `clean` returned `OK` and a following `get_observation` succeeded.
- `claim_non_crop_loss` arbitrary caller loss — v2 risk-first RF-17: not reproducible; `INVALID_AMOUNT` returned for loss > `sumInsuredCents`.
- Domain rejections surfaced as `error` — v2 risk-first RF-11 / certified-organic CE-7: fixed; `DOMAIN_REJECTION_CODES` maps them to `rejected`.
- `appeal_insurance_denial` money faucet — v2 RF-1: fixed (`APPEAL_DENIED/no_denial`).
- Attribution note: many source files were modified concurrently during this audit (working tree was dirty); the probes above were re-run after a transient duplicate-declaration parse error cleared, and all reported outputs are from those successful runs.
