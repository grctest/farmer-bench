# Stage 3 — Suppression math and the live seam (`lady_beetle`)

**Gate: pass with Low doc gap B-F4.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| `beneficialSuppression` defined | `beneficials.ts#beneficialSuppression` (345–368) | source-verified |
| Settlement path reaches fieldPestQuality | `agronomy.ts#fieldPestSuppression` (440–452), `#cropRelevantBeneficialSuppression` call (320–342), `fieldPestQuality` call (1120–1165) | source-verified |
| `beneficialFieldFactor` also live (scouting) | `field-work.ts:511–515` | source-verified |
| Doc names wrong helper | `lat.md/precision-agronomy.md:55` | source-verified |

## Complete trace

The live settlement path is `agronomy.ts#fieldPestSuppression` → `beneficials.ts#cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality`, where `withBeneficials(q) = max(0, 1 − (1−q) × factor)` (`agronomy.ts:586–587, 1148`). `beneficialFieldFactor` (`beneficials.ts:268–288`) is **also** live in the scouting preview (`field-work.ts:511`) and `activeBeneficialReleaseView` (260) — the stale "read-only helper / dead live path" claim is refuted. **B-F4 [Low]:** `lat.md/precision-agronomy.md:55` still names `beneficialFieldFactor` as the helper scaling damage in `fieldPestQuality`; the precise settlement helper is `fieldPestSuppression`/`cropRelevantBeneficialSuppression`. Doc drift only. Efficacy band provenance: `beneficialProvenanceId` (221–229) exists but has no callers — see lacewing BEN-07 for the shared exposure gap. Evidence: source-verified; runtime not probed.
