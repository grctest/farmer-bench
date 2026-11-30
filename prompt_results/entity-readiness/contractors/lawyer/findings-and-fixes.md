# Findings and fixes — Lawyer (paid specialist) (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Contract-review verdict is state-derived and persisted; standing reversal on cancellation is live. Economic result: No profitability claim; residual un-gated sale outlets remain.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/consultation.ts#contractReviewBlock`.

## Open findings

### S-01 — `request_consultation` is an alias, not a provider-visible schema entry (Medium, OPEN)

**Evidence (source-verified).** `tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31`; `findTool` resolves it (`registry.ts:675-677`) but `providerVisibleTools`/`exportToolSchemas` use `nonPlaceholderTools()` (`:741,819`).

**Fix (exact file/symbol).** Register the documented name in `consultationToolEntries` or update docs to the canonical `manage_consultation action=request`.

**Positive regression scenario.** Provider schema listing includes `request_consultation`.

**Negative regression scenario.** Provider sees only `manage_consultation`.

### S-03 — Ready lawyer reply emits notice but no advisory alert naming the next tool (Medium, OPEN)

**Evidence (source-verified).** `consultation.ts#consultationAlerts:1215-1290` gives resolved-advice alerts only to agronomist/crop (`:1251-1271`); due replies post `CONSULT_REPLY_READY` at `:630-639`.

**Fix (exact file/symbol).** Emit a freshness-checked resolved alert for lawyer naming `consultEnablingTool`.

**Positive regression scenario.** A fresh contract review appears in observation with its verdict and next tool.

**Negative regression scenario.** Only a generic notice appears; agent must re-open status.

### S-04 — Lawyer cancellation forfeits the fee silently with no receipt (Medium, OPEN)

**Evidence (source-verified).** `consultation.ts#cancelConsultation:1312-1348` sets `refundable` only for accountant/union_rep; other specialists delete the record with no ledger or receipt entry. The policy is disclosed in the tool description (`tools/registry/consultation.ts:138`) but no forfeiture posting exists.

**Fix (exact file/symbol).** Post a documented forfeiture/reversal entry in `cancelConsultation` for every specialist, or publish an explicit per-specialist forfeiture receipt.

**Positive regression scenario.** A cancelled lawyer consult has a balanced, visible fee outcome.

**Negative regression scenario.** The 30,000c debit remains with no receipt or explanation.

### LAW-06 — Blocked contract verdict is still omitted by spot and specialty sale outlets (Medium, OPEN)

**Evidence (source-verified).** `contractReviewBlock` now gates `markets.ts:139,580,773` and `market-channels.ts:371`, but `markets-specialty.ts` and `markets-tool-sell-spot.ts` call `lienSaleGuard` without it (repo-wide scan), so the same blocked contract can settle on those outlets.

**Fix (exact file/symbol).** Call `contractReviewBlock(state)` beside `lienSaleGuard` in `markets-specialty.ts` and `markets-tool-sell-spot.ts` sale handlers.

**Positive regression scenario.** A blocked verdict is honoured by every contract-sensitive outlet.

**Negative regression scenario.** A blocked verdict stops one channel while spot/specialty settle.


## Resolved since the prior audit

### LAW-05 — Contract-review verdict bound to one outlet only — now multi-outlet — NOW-FIXED

**Evidence (source-verified).** Current `consultation.ts#contractReviewVerdict:119-128` is state-derived and persisted (`:597-599`), and `contractReviewBlock` is consumed at `markets.ts:139,580,773` plus `market-channels.ts:371`. The original "one outlet" claim no longer reproduces; the residual coverage gap is LAW-06.

This stale finding is no longer counted as an open gap; it is retained, separately labeled, so the re-run is auditable.

### S-02 — Booking standing granted at request is now reversed on cancellation — NOW-FIXED

**Evidence (source-verified).** `consultation.ts#cancelConsultation:1350-1384` (commit `54238115`) applies matching `-1` deltas for vet/agronomist+cropConsultant/nutritionist; the prior ratchet gap no longer reproduces.

This stale finding is no longer counted as an open gap; it is retained, separately labeled, so the re-run is auditable.

- **Resolved:** LAW-05 — `consultation.ts#contractReviewBlock` is consumed at `markets.ts` and `market-channels.ts`. Evidence: **source-verified**.
- **Resolved:** S-02 — `cancelConsultation` reverses booking standing on cancellation. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: LAW-06 residual un-gated outlets and silent forfeiture on cancellation remain open. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
