# Findings and fixes — Roller

## RL-01 — `crustingStandFactor` remains a deprecated alias (Low)

- **Location:** `src/farmbench/engine/timing-curves.ts:233-245`.
- **What the prompt claims:** ROLLER-R-02 (crustingStandFactor is a deprecated alias) remains open.
- **What source does:** the function still exists and wraps `crustingEmergenceLossFraction(rain, 'loam')`; the doc comment says new work must call the new curve directly.
- **Why it matters:** two names for the same physics invite drift; a caller can pass a different texture assumption than the live roll path.
- **Fix:** delete the alias or mark it `@deprecated` with a compile-time lint, and migrate any remaining caller to `crustingEmergenceLossFraction`.
- **Positive regression:** no remaining references to `crustingStandFactor`.
- **Negative regression:** existing callers that were migrated produce identical values.

## RL-02 — Cold-start/cold-exposure not applicable to a tankless implement (Low)

- **Location:** `src/farmbench/engine/machinery-system.ts:2555-2560`.
- **What the prompt claims:** cold start and exposure apply to the roller.
- **What source does:** machines without `fuelTankL` and `winterExposureEligible` are skipped.
- **Why it matters:** the prompt's cold-start assertions cannot be exercised on the roller.
- **Fix:** document the exemption or flag stored implements if exposure is intended.
- **Positive regression:** an eligible implement loses condition on a freeze.
- **Negative regression:** a tankless non-eligible implement is unchanged.

## RL-03 — No hard six-night cold-exposure cap (Low)

- **Location:** `src/farmbench/engine/machinery-system.ts:2578-2586`.
- **What the prompt claims:** exposure capped at 6 nights/year.
- **What source does:** loss decays by `1/(1 + exposureCount*0.25)` with no hard night cap.
- **Why it matters:** a long freeze charges more than six nights at decaying amounts.
- **Fix:** add a `coldExposureCount >= 6` guard or correct the prompt.
- **Positive regression:** the seventh freezing night posts zero loss.
- **Negative regression:** the first six nights are unchanged.

## RL-04 (Info) — ROLLER-R-01 appears resolved

- **Location:** `src/farmbench/tools/registry/machinery.ts:607-613` (`duplicateEquipmentAcquisition`).
- **What the prompt claims:** ROLLER-R-01 (second roller purchase allowed) remains open.
- **What source does:** the roller is not in `starting_fleet`, so the helper checks owned machines and returns true; a second buy/lease is refused with `DUPLICATE_EQUIPMENT`.
- **Why it matters:** the prompt's caveat is stale; recording it prevents a future audit re-reporting a closed item.
- **Fix:** none in code; update the prompt/audit note.
- **Positive regression:** second roller buy -> `DUPLICATE_EQUIPMENT`.
- **Negative regression:** first roller buy -> `OK`.
