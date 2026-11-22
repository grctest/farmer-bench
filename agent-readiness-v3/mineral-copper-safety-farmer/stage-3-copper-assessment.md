# Stage 3 — Copper assessment: toxicity risk scoring before supplementation

## Intended behavior (from lat.md)

"assessCopperPoisoning with COPPER_TOXICITY_WITHDRAWAL_DAYS gates copper dosing"; the constants are explicitly "PROVISIONAL — estimate, low confidence" pending veterinary calibration (`lat.md/livestock-systems.md#Nutrition and growth`, `src/farmbench/engine/livestock-nutrition.ts:43-79`). The persona "assesses copper risk before supplementing" — i.e. the agent should be able to score risk *before* committing a dose.

## What works now (seed-1 probe)

- `assessCopperPoisoning` is dose-dependent and pure: only `sheep × mineral-mix` poisons; severity = `min(1, doseMgPerHead / 50)`, with deaths, health penalty, infected share, 28-day withdrawal, and vet bill derived from it (`src/farmbench/engine/livestock-nutrition.ts:420-491`). Probe: sheep (8 head) dosed 4 kg `mineral-mix` → `doseMgPerHead 80`, `severity 1`, `deathsHead 1`, `healthPenalty 28`, `vetCostCents 11000`, `withdrawalDays 28`, `withdrawalTicks 112`, `outcome COPPER_TOXICITY`; `sheep-mineral` dose was clean (`outcome` absent). Constants verified at `src/farmbench/engine/livestock-nutrition.ts:52-79`.
- The dose is **committable** (not a refusal): lot consumed, flags cleared, deaths/health/vet bill/withdrawal booked, herd-level treatment record or per-head stamps applied (`src/farmbench/engine/livestock-nutrition.ts:536-642`, `src/farmbench/tools/livestock/registry-livestock-followups.ts:537-626`). Verified in current code and by probe.
- Vet cost posts to the ledger: probe cash fell by exactly 6500 c on a 2-head dose (`src/farmbench/tools/livestock/registry-livestock-followups.ts:555-589`, `src/farmbench/engine/ledger.ts#postLedgerEntry`).

## What is broken or missing now

- **No pre-dose assessment surface.** `assessCopperPoisoning` is called only inside `mineralsFollowup` *after* the lot is consumed (`src/farmbench/tools/livestock/registry-livestock-followups.ts:541-546`). There is no `assess_copper_risk` tool and no copper field in `buildObservation` (registry scan for copper/mineral/risk tools returned none; `src/farmbench/engine/observe.ts:643`). Risk is reported in the outcome, never offered as a decision input. (MC-03)
- **The tool does not warn before the mistake.** On an invalid lot it returns `accepted: ['mineral-mix','sheep-mineral']` for every species (`src/farmbench/tools/livestock/registry-livestock-followups.ts:494-502`), which actively invites dosing cattle mineral to sheep. The copper-free SKU is not recommended for sheep. (MC-03)
- **Provisional calibration.** All copper constants (160 mg/kg, 50 mg toxic, 28-day withdrawal, vet bill) are pinned placeholders; the scenario's "precision dosing" edge rests on uncalibrated numbers (`src/farmbench/engine/livestock-nutrition.ts:43-72`). (MC-08-adjacent)

## Exact fixes

1. Expose a read-only `assess_copper_risk` tool in the livestock/observe registry that takes `{ herdId, productId, quantityKg }` and returns `assessCopperPoisoning(...)` plus a recommended SKU, with no state mutation. Reference it from the `manage_livestock` `minerals` tool description as a prerequisite.
2. Add a pre-dose guard in `mineralsFollowup`: when `speciesId === 'sheep' && productId === 'mineral-mix'`, return a `partial`/queued result with `enablingTool: 'assess_copper_risk'` and a recommended `sheep-mineral` lot id unless the agent passes an explicit `acceptCopperRisk: true` acknowledgement. Keep the committed-dose behaviour for acknowledged calls so the safety lesson still settles.
3. Change the invalid-lot `accepted` payload (`src/farmbench/tools/livestock/registry-livestock-followups.ts:501`) to a species-aware recommendation (sheep → `['sheep-mineral']`).
4. Replace provisional constants with calibrated values once veterinary data exists; keep the chunk-t6 pin tests updated deliberately.
