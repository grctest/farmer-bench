# Findings and fixes — Feed disaster aid (`feed`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- Audit resolved items hold: event linkage, 30-day notice, documents, acre/pool caps and 45-day lag are live on the claim path; `disaster-aid.ts#disasterAidDedupeKey` returns `ALREADY_FILED`; `credit.ts#emergencyMicroDistressReason` and `events.ts#activeHazardCount` are state-derived authorities; rates/pools are constants.

## Open findings

### FD-01 — High — `apply_grant` is a second, ungated feed-aid authority

source-verified. Beyond `claim_disaster_aid`, `engine/programs.ts#apply_grant` can pay feed disaster aid without the event linkage, notice, document and dedupe gates that the claim path enforces.

**Fix:** Route feed-aid `apply_grant` through `evaluateExtendedProgram` plus `disasterAidDedupeKey` and the same event/document gates.

**Positive regression:** An eligible, deduped event-linked claim posts once on the due day.  
**Negative regression:** A second `apply_grant` for the same kind/event/field/year returns `ALREADY_FILED` and posts no cash.

### FD-02/FD-03 — Medium — Self-attested loss and misreported status readout

source-verified. The filing and status surfaces can overstate eligible events/pool relative to filed state.

**Fix:** Derive the status readout from filed claim state and filed documents.

**Positive regression:** Status matches filed evidence; eligible events and pool agree with the claim path.  
**Negative regression:** A forged self-attestation cannot change the readout or post cash.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — event linkage, 30-day notice, documents, acre/pool caps, 45-day lag, per-event dedupe and authoritative rates are live; FD-01 (a second, ungated `apply_grant` feed-aid authority) remains High.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/programs.ts#evaluateExtendedProgram/#apply_grant`, `tools/registry/disaster-aid.ts#disasterAidDedupeKey`, `engine/events.ts#activeHazardCount`, `engine/credit.ts#emergencyMicroDistressReason`, `engine/finance/transfers-night.ts#grantReceiptsNight`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
