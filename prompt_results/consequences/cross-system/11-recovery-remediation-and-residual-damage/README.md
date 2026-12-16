# Consequence audit 11 - recovery, remediation and residual damage

## Scope
Paid, bounded recovery and the residual damage it leaves: an existing consequential state -> a reachable recovery action -> real cost and bounded gain -> residual damage that still governs re-sale price and survives replay and year rollover.

## Run identity
Seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `individual`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for residual re-sale claims). Runtime **not re-probed**; no tests/lint/typecheck/`lat check`/provider run.

## Evidence classes
**source-verified** from `src/farmbench/**` read this session; **committed-artifact** from `lat.md/`/`CHANGELOG.md`; **historical** prior audits only. No **runtime-probed** claims.

## Overall verdict: Partially functional
Recovery is mostly honest and bounded: treatment keeps its withdrawal (`src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`), drying conserves dry matter and restarts the aging clock only after real moisture removal (`src/farmbench/engine/drying.ts#dryGrainLot`, `#clearWetClockIfDry`), repair restores partial condition from a stable basis (`src/farmbench/engine/machinery.ts#repairMachine`, `#withRecomputedResale`), sprayer cleaning is tracked per machine and per field (`src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor`), disposal is once-keyed, and the residue NAV bucket is capped (`src/farmbench/engine/scoring.ts#RESIDUE_NAV_PASS_CREDIT_CENTS`, `#RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS`, `#RESIDUE_NAV_BUCKET_CAP_CENTS`). One High gap: a caller boolean can clear a persisted honey residue violation for free.

## Technical-support result
Sound in the sampled paths; no crash or double-post found.

## Economic result
Partially sound: attestation-based clearance can restore sale access without a paid test, and drying erases the wet-hold history.

## Coverage caveats
Sampled recovery actions; no runtime replay.
