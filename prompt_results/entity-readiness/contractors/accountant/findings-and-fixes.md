# Findings and fixes — Accountant (paid specialist) (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Fee, lag, reply resolution and lender-artifact settlement are live; `tax.ts#applyTaxElection` is the exported election authority. Economic result: No profitability claim; advisory readiness remains partial.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`.

## Open findings

### ACC-01 — No filed tax return or §179/bonus/MACRS election artifact; only a cash-flow projection key is produced (High, OPEN)

**Evidence (source-verified).** `ConsultDeliverableKind` is the single-value union `cash_flow_projection` (`consultation.ts:188`); `advanceConsultationNight` reads `taxElectionState(state)` only to compute `grounding` and writes one `cash_flow_projection` deliverable (`:566-590`). No filing or election document key is added to `programsState.applications`.

**Fix (exact file/symbol).** Extend `consultation.ts#ConsultDeliverableKind` and `advanceConsultationNight` accountant branch to emit a year-stamped election/filing document key consumed by a tax gate, or narrow `lat.md/finance.md` and the tool description to projection-only.

**Positive regression scenario.** A verified accountant reply yields both a lender projection key and a §179/bonus/MACRS election key; the tax gate reads persisted basis.

**Negative regression scenario.** A low-quality reply yields neither key and no filing benefit is minted.

### S-01 — `request_consultation` is an alias, not a provider-visible schema entry (Medium, OPEN)

**Evidence (source-verified).** `tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31` maps `request_consultation -> manage_consultation`; `findTool` resolves it (`registry.ts:675-677`) but `providerVisibleTools`/`exportToolSchemas` project `nonPlaceholderTools()` only (`:741-743,819`), exposing `manage_consultation` alone.

**Fix (exact file/symbol).** Register the documented name in `consultationToolEntries` or update docs/prompt to the canonical `manage_consultation action=request`.

**Positive regression scenario.** A provider listing schemas sees the documented `request_consultation` name.

**Negative regression scenario.** A provider sees only `manage_consultation` and must discover the alias.

### S-03 — Ready accountant reply emits a notice but no advisory alert naming the next tool (Medium, OPEN)

**Evidence (source-verified).** `consultation.ts#consultationAlerts` posts `CONSULT_REPLY_READY` for due replies in `advanceConsultationNight:630-639`, but its resolved-`advice` alert is restricted to `agronomist`/`crop` (`:1251-1271`); pending alerts call `consultEnablingTool` on an unresolved record, returning the status tool (`:1234-1250,1001-1016`).

**Fix (exact file/symbol).** Emit a freshness-checked resolved-reply alert for accountant using the persisted suggestion and `consultEnablingTool` in `consultation.ts#consultationAlerts`.

**Positive regression scenario.** A fresh accountant reply appears in observation with its suggestion and enabling tool.

**Negative regression scenario.** The agent sees only a generic notice and must re-open `manage_consultation action=status`.

### ACC-05 — Prompt standing-band vocabulary is not the consultation vocabulary (Low, OPEN)

**Evidence (source-verified).** `engine/reputation.ts#reputationBand:96` returns `trusted|good|neutral|watch|blacklisted`; `STRONG/STABLE/WATCH/RESTRICTED` is the separate `engine/lender.ts#lenderStandingBand:993`. Accountant consults are standing-neutral (`consultation.ts:389-498,646-657` has no accountant branch).

**Fix (exact file/symbol).** Map `lat.md/providers.md`/prompt text to `reputationBand` and note lender bands are a separate surface; no source change needed for the neutral behavior.

**Positive regression scenario.** Docs and tool output use the same band names.

**Negative regression scenario.** An agent expects a STRONG/STABLE/WATCH/RESTRICTED field that never appears on a consult.


## Resolved since the prior audit

### S-02 — Booking standing granted at request is now reversed on cancellation — NOW-FIXED

**Evidence (source-verified).** Commit `54238115` added `adjustReputation(..., -1, ...)` in `consultation.ts#cancelConsultation:1350-1384` for vet/agronomist+cropConsultant/nutritionist, mirroring the `+1` grants at `:466-498`. The prior "ratchet on book+cancel" gap no longer reproduces.

This stale finding is no longer counted as an open gap; it is retained, separately labeled, so the re-run is auditable.

- **Resolved:** S-02 — `consultation.ts#cancelConsultation` reverses booking standing on cancellation. Evidence: **source-verified**.
- **Resolved:** Fee, lag, reply resolution and lender-artifact settlement live; `tax.ts#applyTaxElection` / `TAX_ELECTION_PREFIX`. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: Discovery naming and ready-reply alerts remain open. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
