# Gate 1 — Triggerable and reachable (sunflower)

Verdict: **Pass (source-derived; not re-probed).**

- Plant/late plant: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); May 1–Jun 15 window (`sunflower.json`); non-blocking `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`).
- No hives: hive placement is an agent action (`manage_bees`); `pollinationSensitivity` (`src/farmbench/engine/bees.ts`) and `beeHazardYieldFactor` (`src/farmbench/engine/crop-quality.ts`) consume hive state.
- Head rot: `sclerotiniaDiseasePressure` (`src/farmbench/engine/pests.ts:655`) and `sclerotiniaTimingGrade` (`src/farmbench/engine/crop-quality.ts:2092`) are driven by weather plus a skipped spray.
- Frost at flowering/seed fill: `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`) and `plantingFrostStandFails` (`work-order-planning.ts:356`).
- Bird damage / shatter: `birdDamagePctForExposure` (`src/farmbench/engine/wildlife.ts:448`), `dryBeanPodShatterLb`/`shatterLossFactor`.
- No harvest: harvest is agent-initiated.
- Damp bin: `store_grain`/`manage_storage` + `binEntryAllowed` (`src/farmbench/engine/drying.ts:1860`).

Persisted state: stand, `infectionPressure`, lot in pounds. Observation: field/pest/storage alerts. Recovery: replant, spray, hives, drying. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.
