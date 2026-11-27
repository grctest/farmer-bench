# Findings and fixes — accountant contractor

Ranked by severity. Every finding is **source-verified (SV)** unless stated; no runtime probe was performed. "Fix" names the current owner symbol — this audit did not modify source, tests, catalogs, config or `lat.md/`.

## F-01 — Critical: the accountant produces no filing, depreciation election or lender cash-flow projection

**Defect (SV).** A `manage_consultation action=request` for `specialistId:'accountant', topic:'finance'` charges 20,000¢ and appends a `ConsultationRecord` (`src/farmbench/engine/consultation.ts:121-136,182-275`). After the lag, `advanceConsultationNight` (`:282-345`) writes only `confidence` and a `suggestion` drawn uniformly from `CONSULT_SUGGESTIONS` (`:111-119,318-322`) plus a notice. There is no artifact field, no document marker and no consumer: the sole `suggestion` reader in `src/` filters `topic==='crop' && specialistId==='agronomist'` (`src/farmbench/tools/registry/field-work-resistance.ts:127-153`). §179/bonus/MACRS are derived independently in `src/farmbench/engine/tax.ts:104-129,344-354,371-423`; lender `cash_flow_projection` is filed by name in `src/farmbench/tools/registry/finance-credit.ts:443-479`. This is a core-loop blocker for the advertised service (prompt §3 stage 2, §4 lender/tax bullets) — the fee buys no state-changing deliverable.

**Fix (exact symbols).** In `src/farmbench/engine/consultation.ts:121-136`, add an optional `deliverable` to `ConsultationRecord` (kind, basis year/day, document key, quality). In `advanceConsultationNight` (`:282-345`), for accountant+finance derive it from persisted truth — `taxElectionState(state)` (`tax.ts:104`), `buildCashFlowReport(state.ledger)` (`src/farmbench/engine/financial-report.ts:268`) and `state.inventory` — and write a `lender_doc:` marker through the lender document seam. Make `lenderPackageStatus` / `lenderFiledDocuments` (`src/farmbench/engine/lender.ts:85-94,385-393`) and `file_lender_package` (`finance-credit.ts:443-479`) consume that marker. Surface `deliverable` in `consultationToolEntries` status (`src/farmbench/tools/registry/consultation.ts:70-80`) and validate it in `assertConsultationState` (`src/farmbench/engine/state/invariants-extra.ts:~1010-1044`).

**Positive regression:** With a fixed seed, request accountant on day 1 with a detailed finance brief, run five Night ticks, assert a persisted deliverable keyed to the consultation id, assert `lenderFiledDocuments` contains `cash_flow_projection`, and assert a low-quality draw degrades the filing/election or package completeness.

**Negative regression:** The same request with `topic:'crop'` or `specialistId:'agronomist'` produces no finance deliverable; a request with cash below 20,000¢ produces no record, no deliverable and an unchanged ledger.

## F-02 — High: fee, lag, accuracy, bias and topic scope are not discoverable before booking

**Defect (SV).** `SPECIALISTS` holds the exact constants (`consultation.ts:41-48`) but `manage_consultation action=status` exposes only `Object.keys(SPECIALISTS)` (`src/farmbench/tools/registry/consultation.ts:69`). The handler returns `arrivalDay` only after booking (`:54-56`). The tool description (`:25-26`) says "latency and confidence" without numbers. No other tool reads `SPECIALISTS`, so the agent cannot know the 20,000¢ price, 5-day lag, 0.88/0.02 quality band or `finance` topic scope in advance — material friction against prompt §3 stage 1/3.

**Fix (exact symbols).** In `src/farmbench/tools/registry/consultation.ts:64-83`, project `{id,label,costCents,lagDays,accuracy,bias,conflict,topics}` from `SPECIALISTS` and `SPECIALIST_TOPICS` (`consultation.ts:99-108`) instead of bare keys; add the same summary to the description at `:25-26`. No engine change required.

**Positive regression:** `status` called before any booking returns accountant with `costCents:20000`, `lagDays:5`, `accuracy:0.88`, `bias:0.02`, `conflict:false`, `topics:['finance']`.

**Negative regression:** A request with an unknown specialist id still returns `UNKNOWN_PRODUCT` with no charge and no status pollution.

## F-03 — High: lender `cash_flow_projection` gate is a name-only marker, bypassing the accountant entirely

**Defect (SV).** `LENDER_PACKAGE_DOCUMENTS` lists `cash_flow_projection` (`src/farmbench/engine/lender.ts:42-49`), but `file_lender_package` writes `lender_doc:<name>` strings from caller-supplied names with no content validation (`src/farmbench/tools/registry/finance-credit.ts:443-479`), and `lenderPackageStatus` only checks set membership (`lender.ts:85-94`). Any agent can satisfy the projection requirement for free, independent of any consultation; the accountant's supposed projection cannot be validated even if produced.

**Fix (exact symbols).** Change `file_lender_package` (`finance-credit.ts:443-479`) to require a verified artifact id for `cash_flow_projection` (e.g. `lender_doc:cash_flow_projection:<consultId>`) from a resolved accountant `ConsultationRecord.deliverable` (F-01). Extend `lenderFiledDocuments` (`lender.ts:386-393`) to parse and verify the id, and have `lenderPackageStatus` count only verified documents. Reject an unverified marker with `VALIDATION_ERROR` / `MISSING_DOCUMENT`.

**Positive regression:** Filing after a resolved accountant reply yields `packageStatus.complete=true`; before the reply the band is `WATCH` (`lenderStandingBand`, `lender.ts:853-865`).

**Negative regression:** Filing `cash_flow_projection` by name alone, or with an agronomist/union-rep artifact, is rejected and leaves `programsState.applications` unchanged.

## F-04 — High: accuracy/bias shape only a displayed confidence label; the suggestion is uniform noise

**Defect (SV).** `advanceConsultationNight` computes `skill = accuracy*briefQuality` and `confidence = clamp(skill - bias + (draw-0.5)*0.2, 0.3, 1)` (`consultation.ts:299-315`), but `suggestion = CONSULT_SUGGESTIONS[floor(draw*5)]` (`:318-322`) is an independent uniform draw, so accuracy/bias do not grade the advice content. For the accountant, no gate reads `confidence` at all — the only live consumer is the agronomist crop spray block (`field-work-resistance.ts:127-153`). A poor roll changes only a label, violating prompt §3 stage 7.

**Fix (exact symbols).** In `src/farmbench/engine/consultation.ts:299-323`, derive `suggestion` from a state-derived quality signal for accountant+finance and publish a `financeAdviceQuality` value consumed by `lenderPackageStatus`/`file_lender_package` (`finance-credit.ts:443-479`) or the tax filing read (`src/farmbench/tools/registry/finance-filings.ts:125-179`). If the accountant is intentionally advisory-only, remove the accuracy/bias claims from `SPECIALISTS.accountant` (`consultation.ts:41-48`) and the design docs rather than advertising an effect that does not exist.

**Positive regression:** A seeded low-confidence accountant roll degrades projection/election quality or package completeness; a high-confidence roll does not.

**Negative regression:** The agronomist spray gate and non-finance specialists retain identical behavior before and after the change.

## F-05 — Medium: no consultation-level idempotency, cancellation or refund

**Defect (SV).** `manage_consultation` supports only `request` and `status` (`src/farmbench/tools/registry/consultation.ts:30-86`). Dispatcher idempotency is generic (`native:<roundsUsed>:<hash>` / `<callId>:<hash>`, `src/farmbench/runner/dispatcher.ts:774-793`); a repeat in a different round or with a new callId creates a new record id (`CONSULT-<year>-<day>-<index>`, `consultation.ts:234`) and charges another 20,000¢ (`:246-262`), bounded only by the six-per-specialist cap. There is no cancel action and no refund if the run ends before arrival (stage 8).

**Fix (exact symbols).** Add optional `requestKey` to the request args and `ConsultationRecord` (`consultation.ts:121-136`); in `requestConsultation` (`:183-275`) reject an existing key with a specific `DUPLICATE_CONSULT` code. Add `action:'cancel'` in `consultationToolEntries` (`tools/registry/consultation.ts:30-86`) that only applies while `suggestion===undefined`, posts a reversed balanced ledger entry and removes/marks the record; define an expiry refund in `advanceConsultationNight` (`:282-345`) or at terminal settlement. Update `assertConsultationState` (`invariants-extra.ts:~1010-1044`) for the cancelled state.

**Positive regression:** Reusing the same `requestKey` yields one record and one 20,000¢ debit; cancelling a pending consult restores cash, keeps the ledger balanced and suppresses the ready notice.

**Negative regression:** Cancelling after arrival returns `VALIDATION_ERROR` with unchanged state; a replayed call id with different arguments cannot reuse a stale result.

## F-06 — Medium: per-specialist and total caps are run-wide, blocking a second-year engagement

**Defect (SV).** `MAX_CONSULTATIONS=24` and `MAX_CONSULTS_PER_SPECIALIST=6` (`consultation.ts:75-78`) are checked against the entire `requests` array (`:213-222`) and mirrored by `assertConsultationState` (`invariants-extra.ts:1015-1043`). A two-year run that uses six accountant consults in year 1 cannot book a seventh in year 2, contradicting prompt §3 stage 12.

**Fix (exact symbols).** In `src/farmbench/engine/consultation.ts:213-222`, compute the per-specialist count over `request.requestedYearIndex === clock.yearIndex` (or prune retained records older than one year while preserving ID uniqueness), and update the cap check in `assertConsultationState` (`invariants-extra.ts:1015-1043`) to match.

**Positive regression:** Six accountant consults in year 1 followed by one in year 2 succeeds with a fresh 5-day arrival (`requestedYearIndex:1`).

**Negative regression:** Seven accountant consults within a single year return `RECORD_CAP_EXCEEDED` with no charge.

## F-07 — Low: tool catalog omits the consultation registry group

**Defect (SV/CA).** `lat.md/tool-catalog.md:37-43` lists the Info/compliance/systems registry groups but not `consultationToolEntries`, even though `registry.ts:25,130` wires it and `lat.md/information-programs.md:51-55` documents it. This is documentation drift that hides the consultation surface from the canonical tool map. (The audit itself did not edit `lat.md/`.)

**Fix (exact symbols).** Add `[[src/farmbench/tools/registry/consultation.ts#consultationToolEntries]]` to the Info/compliance/systems paragraph in `lat.md/tool-catalog.md:37-43`.

**Positive regression:** The tool-map documentation gate resolves the section and the catalog lists one `manage_consultation` entry in the `observe` domain.

**Negative regression:** Removing or renaming that symbol makes the doc link fail validation, catching future drift.

## F-08 — Low: unknown specialist id returns a generic catalog code

**Defect (SV).** `requestConsultation` returns `UNKNOWN_PRODUCT` for an invalid specialist (`consultation.ts:190-192`) even though the failure is a specialist-id error; the result data does not echo the offending id, making recovery less specific than the topic-scope rejection (`:196-207`) which includes `field/reason/specialistId/topic`.

**Fix (exact symbols).** In `src/farmbench/engine/consultation.ts:190-192`, return `UNKNOWN_SPECIALIST` with `data:{specialistId}` and register the code in `src/farmbench/tools/tool-codes.ts` canonical set; keep `UNKNOWN_PRODUCT` for product lookups.

**Positive regression:** An unknown specialist id returns `UNKNOWN_SPECIALIST` with the id echoed and `status:'rejected'`, no charge.

**Negative regression:** Valid `accountant` id with a short brief still returns `VALIDATION_ERROR` and no state change.
