# Findings and fixes — Grazing disaster aid (`grazing`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- Audit resolved items hold: grazing has distinct rate/pool/documents from feed aid and event-kind membership is enforced; dedupe by kind/event/field/year and once-only Night settlement are live; `emergency-response.ts#REPLANT_SEED_UNITS/#REPLANT_YIELD_FACTOR` and `water-operations.ts#applyReplantFieldCompletion` back the replant seam.

## Open findings

### GD-01 — High — `apply_grant` is a second, ungated grazing-aid authority

source-verified. `engine/programs.ts#apply_grant` can pay grazing aid without the event-kind and prerequisite gates enforced by `claim_disaster_aid`.

**Fix:** Route grazing `apply_grant` through `evaluateExtendedProgram` and `disasterProgramPrerequisites`.

**Positive regression:** An eligible, deduped grazing claim posts once on the due day.  
**Negative regression:** A second or ineligible grant is refused with a specific code and no cash.

### GD-04 — Medium — No double-recovery cap against feed aid or insurance

source-verified. Grazing aid can be collected alongside feed aid/insurance for the same event without a shared cap.

**Fix:** Add a per-event/field/year recovery cap shared across disaster aid and indemnity paths.

**Positive regression:** Combined recoveries are capped; a second claim above the cap is refused.  
**Negative regression:** Each payout is settled once; the cap is derived from filed state.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — distinct grazing rate/pool/documents, event-kind membership, dedupe and once-only Night settlement are live; GD-01 (ungated `apply_grant`) and GD-04 (double-recovery cap) remain.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/programs.ts#evaluateExtendedProgram/#apply_grant`, `tools/registry/disaster-aid.ts#disasterAidDedupeKey`, `engine/emergency-response.ts#REPLANT_SEED_UNITS/#REPLANT_YIELD_FACTOR`, `engine/water-operations.ts#applyReplantFieldCompletion`, `engine/finance/transfers-night.ts#grantReceiptsNight`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
