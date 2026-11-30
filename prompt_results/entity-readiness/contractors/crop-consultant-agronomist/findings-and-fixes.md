# Findings and fixes — Crop consultant / agronomist (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Standing reversal on cancellation is live; `soil.ts#nitrateLeachingKgHa` is the exported diagnostic authority. Economic result: No profitability claim; advisory readiness remains partial.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`.

## Open findings

## S-01 — Medium: request_consultation is an alias, not a provider-visible schema entry

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31 maps request_consultation -> manage_consultation; findTool resolves it (registry.ts:675-677), but providerVisibleTools (registry.ts:741-743) and exportToolSchemas (:807-820) project nonPlaceholderTools() — only manage_consultation is exposed.

**Impact.** A provider listing schemas cannot find the documented request_consultation name and must discover the canonical manage_consultation action=request form, though direct calls by the documented name still route correctly through findTool.

**Fix (exact file/symbol).** Register the documented name as a provider-visible entry, or update docs/prompt to the canonical manage_consultation action=request.

- **Positive regression:** A provider listing schemas sees the documented request_consultation name.
- **Negative regression:** A provider listing schemas cannot find the documented name and must discover the alias.

---

## S-03 — Medium: ready replies emit a notice but no advisory alert naming the next tool for most specialists

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** consultation.ts#consultationAlerts emits resolved-advice alerts only for agronomist/crop (:1251-1271) and expiry alerts for union_rep (:1272-1289); pending alerts call consultEnablingTool on an unresolved record (:1234-1250). CONSULT_REPLY_READY is posted at :630-639 and mapped at observe-alerts.ts:2297.

**Impact.** For vet, nutritionist, accountant, lawyer and other specialists the agent sees only a generic ready notice plus a status prompt and must re-open status to learn the suggestion and next tool.

**Fix (exact file/symbol).** Emit a resolved-reply alert for every specialist whose reply is fresh, using the persisted suggestion to name the next enabling tool via consultEnablingTool.

- **Positive regression:** A resolved vet/nutritionist/accountant/lawyer reply appears in observation with its suggestion and next tool.
- **Negative regression:** The agent sees only a generic notice plus a status call.

---

## S-04 — Medium: cancellation refunds only accountant and union-rep; other specialists forfeit silently

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** consultation.ts#cancelConsultation:1312-1315 sets refundable = (accountant || union_rep) && costCents > 0; other specialists delete the record with no ledger reversal (:1335-1349). The policy is published in the tool description, which mitigates disclosure but still leaves no forfeiture receipt.

**Impact.** A cancelled vet/agronomist/nutritionist consult keeps the fee debit with no balanced receipt or explicit forfeiture posting, even though standing is now reversed (S-02).

**Fix (exact file/symbol).** Make the refund policy explicit and published per specialist and post a documented forfeiture entry (or refund) for every specialist.

- **Positive regression:** A cancelled consult has a visible, balanced fee outcome.
- **Negative regression:** The fee debit remains with no receipt, record or explanation of the forfeiture.

---

## AGR-05 — Medium: declared conflict does not force seek_second_opinion

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** consultation.ts#advanceConsultationNight:555-595 sets conflictNoted:true and tilts the action draw by specialist.bias, but only confidence < 0.6 yields seek_second_opinion. A spray gate blocks low-confidence/second-opinion crop advice unless secondOpinion.cleared (field-work-resistance.ts:177-206) — a partial mitigation — but a confident conflicted treat still clears the gate.

**Impact.** A conflicted agronomist can issue a confident treatment recommendation that is labelled disclosed yet remains directly actionable without a second opinion.

**Fix (exact file/symbol).** When specialist.conflict is true and the suggestion is a confident treat/change_plan, return seek_second_opinion or require secondOpinion.cleared before any downstream gate accepts it.

- **Positive regression:** A conflicted agronomist answer cannot clear a spray/plan gate without a second opinion.
- **Negative regression:** A conflicted answer is labelled disclosed yet recommends treatment and can be acted on directly.

---

No source, test, catalog, configuration or `lat.md/` file was modified during this audit.

## Resolved since the prior audit

- **Resolved:** S-02 — `consultation.ts#cancelConsultation` reverses the request-side +1 for agronomist/cropConsultant. Evidence: **source-verified**.
- **S-02 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`; the prior open claim no longer reproduces. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: S-01 (alias-only schema), S-03 (missing ready alerts), AGR-05 (conflict does not force second opinion) remain Medium. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
