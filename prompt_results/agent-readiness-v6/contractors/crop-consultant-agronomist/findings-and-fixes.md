# Findings and fixes — Crop consultant / agronomist (re-run 2026-11-28)

Source-first re-audit. Every gap was re-verified against current `src/`; resolved items are labelled **NOW-FIXED** and are not open findings.
Severity rubric as in the prompt.

**Audit persona (recorded once, used for every stage).** Fixed seed `farmbench` (handler fallback; no dispatcher or model run was made); ruleset `standard`; shipped opening farm with the relevant herd/cash seam; horizon 365 days / 1,460 ticks / four phases. Evidence classes: **source-verified** (direct read of current `src/`), **committed-artifact** (dated prior report), **runtime-probed** (none — no probe was authorized), **historical** (superseded). No `bun test`, check chain or live provider was run.

| ID | Severity | Status |
|---|---|---|
| S-01 | Medium | OPEN |
| S-02 | Medium | NOW-FIXED |
| S-03 | Medium | OPEN |
| S-04 | Medium | OPEN |
| AGR-05 | Medium | OPEN |

---

## S-01 — Medium: request_consultation is an alias, not a provider-visible schema entry

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31 maps request_consultation -> manage_consultation; findTool resolves it (registry.ts:675-677), but providerVisibleTools (registry.ts:741-743) and exportToolSchemas (:807-820) project nonPlaceholderTools() — only manage_consultation is exposed.

**Impact.** A provider listing schemas cannot find the documented request_consultation name and must discover the canonical manage_consultation action=request form, though direct calls by the documented name still route correctly through findTool.

**Fix (exact file/symbol).** Register the documented name as a provider-visible entry, or update docs/prompt to the canonical manage_consultation action=request.

- **Positive regression:** A provider listing schemas sees the documented request_consultation name.
- **Negative regression:** A provider listing schemas cannot find the documented name and must discover the alias.

---

## S-02 — Medium: booking standing reversal on cancellation is now implemented

**Status:** NOW-FIXED. **Evidence class:** source-verified.

**Where.** consultation.ts#cancelConsultation:1350-1384 applies -1 for vet, -1 for agronomist (and -1 for cropConsultant), and -1 for nutritionist, mirroring the +1 granted at request (:466-498); settlement applies -1 for seek_second_opinion and +1 otherwise (:642-667).

**Impact.** The stale 'book+cancel ratchets standing' finding no longer reproduces for the tracked specialists.

**Fix (exact file/symbol).** No source change required. Keep the reversal deltas paired with the request-time grants.

- **Positive regression:** Cancel-before-reply leaves standing at its pre-booking value.
- **Negative regression:** Repeated book+cancel cycles raise standing (would be a regression).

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
