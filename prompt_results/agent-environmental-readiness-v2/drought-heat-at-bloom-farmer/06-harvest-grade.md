# Stage 6 - Harvest and grade

Re-audit, static only: no runtime probe. **source-verified**.

## What works

- `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
  is a real state-changing tool: Evening-only (lines 68-74), one processing
  day (lines 75-92), withdrawal-aware (lines 101-123), capacity-bounded
  through `harvestCapacity` (lines 171-193), labour-priced (lines 212-233),
  and it mints a graded saleable lot, updates buyer standing and appends a
  chain-audit row (lines 236-404).
- Drought-depressed nectar does reach extractable honey and cash: the colony's
  `honeyKg` is what harvest reads (`totalHoneyKg`, lines 138-142), and the
  apiary tick's forage index is the drought path (stage 3).
- Grade is state-derived, not caller-declared: `honeyGrade`
  (`apiary-quality.ts`, lines 169-221) reads moisture, floral purity,
  crystallisation, residue and smoke taint; caller grade fields are reported
  as ignored (`registry-apiary-harvest.ts`, lines 241-251).
- Storage quality (`apiaryStorageQuality`, lines 390-443) and smoke taint
  (`smokeHoneyTaintRisk`, lines 78-88) are weather-linked, and the storage
  climate is advanced nightly from ambient temperature/humidity
  (`bees-winter-storage.ts#settleApiaryWinterAndStorage`, lines 107-145).

## Gaps

- **Honey grade still largely ignores drought and heat (L2, partially
  resolved).** `honeyGradeFromHiveState` (`apiary-quality.ts`, lines 743-761)
  takes no drought or heat input. Moisture and floral purity are latched the
  first time the apiary tick runs: `settleApiaryWinterAndStorage` returns
  `entry.honeyMoisturePct ?? 15 + (ambientHumidity - 50) * 0.08` and
  `entry.honeyFloralPurityPct ?? (blooming ? 92 : ...)` (lines 119-123), and
  the tick writes them back (`bees.ts`, lines 1544-1548), so after the first
  tick they never move with later weather. Only smoke taint keeps changing the
  grade. A drought or a heat-blasted bloom cannot lower purity or raise
  moisture.
- **No drought-depressed estimate at harvest.** The harvest result publishes
  the honey pile, capacity and unharvested kg (lines 424-428) but no expected
  value under the current drought/heat state and no reason code, so the agent
  cannot attribute a poor lot to the environment rather than to its own
  management. (Low)
- The honey grade shown in the top-level observation's quality detail is
  recomputed from raw fields with defaults (`observe.ts`, lines 613-626)
  rather than the persisted `honeyGrade`/`storedGrade`, so the same colony can
  read differently in `get_food_safety_status` and `get_apiary_quality`.
  (Low)

## Verdict

**Functional for quantity and settlement.** Drought reaches cash through
stores; grade is only nominally weather-linked (one-shot humidity/bloom latch
plus smoke), and heat at bloom changes no grade at all.
