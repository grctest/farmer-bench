# Stage 3 — Suppression math and the live seam (`lacewing`)

**Gate: pass with gaps BEN-05 (Low), BEN-07 (Medium).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| `beneficialSuppression` live in settlement | `beneficials.ts#beneficialSuppression` (345–368), `agronomy.ts#fieldPestSuppression` (440–452), `fieldPestQuality` (1148) | source-verified |
| Doc names wrong helper | `lat.md/precision-agronomy.md:55` | source-verified |
| Provenance computed, no callers | `beneficials.ts#beneficialProvenanceId` (221–229) | source-verified |

## Complete trace

The settlement path `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality` (`withBeneficials` at 586–587, call at 1148) is live; the stale "dead live path / beneficialFieldFactor read-only" claim is refuted. **BEN-05 [Low]:** `lat.md:55` names `beneficialFieldFactor` instead of the settlement helper — doc drift only; both helpers are live. **BEN-07 [Medium]:** `beneficialProvenanceId` (221–229) computes `beneficial-lacewing-release-band` but has no callers in `src/`; neither the release result nor the status view links a release to its provisional/source-register provenance row (committed-artifact in `catalog/provisional.ts`/`source-register.ts`). Evidence: source-verified + committed-artifact; runtime not probed.
