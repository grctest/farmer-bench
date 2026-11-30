# Findings and fixes — Union representative (paid specialist) (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Closed schema, requestKey dedupe and standing reversal are live; `workforce.ts#MAX_SPEND_AUTHORITY_CENTS` is the bounded authority. Economic result: No profitability claim; advice never changes a wage or condition term.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.

## Open findings

### M-1 — Advice gates payroll payment only; no wage or working-condition term changes (Medium, OPEN)

**Evidence (source-verified).** Repo-wide caller search finds `unionRepLabourBlock` used only at `tools/registry/labor-payroll.ts:51` (`pay_payroll`). No wage-setting, hire or condition tool reads `unionRepLabourAdvice`; `information-programs.md:67` documents the effect as advisory-only.

**Fix (exact file/symbol).** Wire `unionRepLabourBlock` into `tools/registry/labor.ts` so advice changes a persisted wage/condition term, or document union_rep strictly as a payroll gate and add a priced benefit in `consultation.ts#unionRepLabourAdvice`.

**Positive regression scenario.** A high-confidence labour reply lowers a persisted wage premium or clears a condition flag consumed by payroll.

**Negative regression scenario.** A stale/low reply still returns ADVICE_EXPIRED/BELOW_ACTION_THRESHOLD; no consult stays neutral.

### M-2 — Routed union_notice calls the engine directly, not the registered consult_union_rep tool (Medium, OPEN)

**Evidence (source-verified).** `tools/registry/letters.ts#letterDispatcher:49-59` calls `requestConsultation` with a hard-coded brief and letterId as requestKey; no `findTool`/`invokeTool` call exists. The description at `:98` now correctly states the engine action is used directly.

**Fix (exact file/symbol).** Resolve via `findTool('consult_union_rep')` and invoke with the letter-derived brief/requestKey, or keep the disclosed direct-engine path (both now dedupe on requestKey).

**Positive regression scenario.** A routed notice and a direct call with the same letter id yield one consult and one 5,000c debit.

**Negative regression scenario.** A routed action outside the map returns `UNSUPPORTED_LETTER_ACTION` and posts no fee.

### L-1 — Legacy union-rep replies without expiry stamps stay fresh forever (Low, OPEN)

**Evidence (source-verified).** `consultation.ts#unionRepLabourAdvice:1088-1091` substitutes `Number.POSITIVE_INFINITY` when `expiresYearIndex`/`expiresDay` are absent, so an older snapshot can never go stale at the payroll gate.

**Fix (exact file/symbol).** Derive a conservative expiry from arrival stamps + STALE_ADVICE_DAYS via `addInfoDays` in `unionRepLabourAdvice`, bounded by the horizon.

**Positive regression scenario.** A simulated legacy reply older than the stale window returns `stale:true` and payroll returns ADVICE_EXPIRED.

**Negative regression scenario.** A freshly resolved stamp-less reply stays fresh and allows payroll.


## Resolved since the prior audit

### H-1 — `consult_union_rep` exported schema omitted every handler argument — FIXED — NOW-FIXED

**Evidence (source-verified).** `tools/registry/consultation.ts:313-324` now declares a closed schema with brief/question/requestKey/key/letterId and `anyOf` required brief|question; `exportToolSchemas` publishes it.

This stale finding is no longer counted as an open gap; it is retained, separately labeled, so the re-run is auditable.

### H-2 — Same-day duplicate booking / two-path double-charge — FIXED — NOW-FIXED

**Evidence (source-verified).** `consultation.ts:345-355` dedups by requestKey and `:362-367` uses `>= 0`; the routed letter (`letters.ts:56-58`) and direct tool (`registry/consultation.ts:330,337`) both pass a requestKey, so one grievance books and charges once.

This stale finding is no longer counted as an open gap; it is retained, separately labeled, so the re-run is auditable.

- **Resolved:** H-1 — `consult_union_rep` exports a closed schema (brief/question/requestKey/letterId). Evidence: **source-verified**.
- **Resolved:** H-2 — same-day duplicate booking deduped by `requestKey`. S-02 — `cancelConsultation` reverses standing. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: Advice has no wage/condition effect and legacy replies never expire. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
