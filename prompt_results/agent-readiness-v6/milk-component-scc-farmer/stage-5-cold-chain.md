# Stage 5 — Cold chain (milk-quality farmer)

**Stage verdict: Partially functional.** Tank warming/cooling, dump share, notices and paid recovery are live, but the collection path honours the raw tank temperature while the sale path clamps it (MC-01).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Per-tick warming/cooling and dump share | `dairyTankTick:343`, `nextTankTempC:115`, `tankDumpShare:317`, `tankDumpNotice:375` (`engine/dairy-operations.ts`) | source-verified | pass |
| Collection honours persisted/overridden tank temp | `tools/livestock/registry-livestock.ts:1338-1353` | source-verified | pass |
| Sale clamps tankTempC to safe max | `tools/livestock/registry-livestock-sales.ts:764-774`, `Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)` | source-verified | MC-01 (High) |
| Paid recovery actions | `manage_dairy action=cool_tank|service_cooler` (`animalCareToolEntries:1897`) | source-verified | pass |

## Complete trace

- **Public tools:** `manage_dairy action=cool_tank|service_cooler`, `manage_livestock action=collect`.
- **Registration / availability:** `animalCareToolEntries:1897`, `livestockToolEntries:81`; cash/prereq gating.
- **Handler → engine:** `dairyTankTick:343` warms/cools; `tankDumpShare:317` computes dumped units; `milkAndBlock:461` evaluates block reasons.
- **Scheduler / Night caller:** `advanceHerdForTick` Night dairy pass; emergency Night effects.
- **Persisted state / invariants:** tank temp, dump notices; `assertLivestock`.
- **Observation / alert:** `tankDumpNotice:375`.
- **Ledger / NAV:** recovery actions post balanced costs.
- **Repeatability:** repeated cooling cycles.

**MC-01 (High):** pass head-weighted `milkTankTempC` unclamped to `milkAndBlock` at sale, then apply `tankDumpShare` once on the same value (as collection does). Positive: a 9 °C tank is rejected with `TEMPERATURE` at both collect and sale. Negative: a 3 °C tank passes both with no dump share.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) MC-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
