# PPE, heat and safety — flower cutting crew

**Verdict: Partially functional — PPE/heat/filings are live but no cut-resistant PPE or bloom heat gate (F-05).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| PPE catalog | `PPE_PROFILES` (`labour-compliance.ts:132-157`) | chemical/applicator oriented; no `cut_gloves` (F-05) | source-verified |
| Purchase gate | `buyPPE` (`labour-compliance.ts`) | live handler clears gate | source-verified |
| Heat | `heatInjuryFactor` (`safety-system.ts:73`, called `labor-system.ts:943`) | reads nightly `tMaxC` | source-verified |
| Incidents | `rollInjury` uses `safetyIncidentRate × ppeHazardFactor` (`labor-system.ts:218-220`) | real consequence | source-verified |
| Filings | `LABOUR_FILING_IDS`, `fileLabourFiling`, `advanceLabourComplianceNight` | live with penalty posting | source-verified |

## Trace

The safety stack has real consequences; the gap is that no `cut_gloves` profile or bloom-window heat gate is bound to a flower cut. F-05 (Medium).

## How to fix

Add `cut_gloves` to `PPE_PROFILES` and require it plus `heatInjuryFactor` in the `flower_cut` activation gate.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `F-05`. No runtime provider or full suite was run.
