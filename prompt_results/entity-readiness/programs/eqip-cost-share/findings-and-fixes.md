# Findings and fixes — EQIP cost-share (`eqip`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- Audit resolved items hold: `evaluateExtendedProgram` returns documented rejection codes; `apply_grant` writes a state-bound record settled once by `grantReceiptsNight`; stacking includes `eqip:crp` in both paths; `infrastructure-service.ts#fieldInfrastructureServiceFactor` is the state-derived practice-condition authority; `tax.ts#recordedTaxElectionAssetClass` supplies the election basis.

## Open findings

### EQ-01 — High — Published rate and lag diverge from the calibrated band

source-verified. `engine/programs.ts` prices from `definition.rateCentsPerAcre` constants while the published program description can advertise a different band/lag than `finance/transfers-night.ts#grantReceiptsNight` applies.

**Fix:** Publish the calibrated band/lag and source both the readout and settlement from that single constant.

**Positive regression:** The quoted rate/lag equals the Night-posted amount and day.  
**Negative regression:** A caller-supplied rate cannot alter posted cash.

### EQ-02 — High — Practice cost is caller-declared

source-verified. Cost-share eligibility can accept a caller-declared practice cost rather than a catalog/state-derived one.

**Fix:** Derive practice cost from the catalog definition or filed invoices in `programs.ts#evaluateExtendedProgram`.

**Positive regression:** A filed, catalog-backed cost qualifies and posts once.  
**Negative regression:** A forged cost label is rejected; no cash is posted.

### EQ-03/EQ-04 — Medium — Preapproval/conservation are caller booleans with no persisted record

source-verified. Preapproval/conservation booleans are caller-supplied and no persisted preapproval record/tool exists.

**Fix:** Require a state-bound preapproval record and derive the flags from it.

**Positive regression:** A recorded preapproval qualifies; the record is readable via a status tool.  
**Negative regression:** A hand-built `preapproval: true` flag cannot qualify the practice.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — `evaluateExtendedProgram` rejection codes, state-bound `apply_grant`, `eqip:crp` stacking conflicts, `grantReceiptsNight` once-only settlement and `fieldInfrastructureServiceFactor` are live; EQ-01/EQ-02 remain High.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/programs.ts#evaluateExtendedProgram/#apply_grant/#programStackingConflict`, `engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`, `engine/tax.ts#recordedTaxElectionAssetClass`, `engine/finance/transfers-night.ts#grantReceiptsNight`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
