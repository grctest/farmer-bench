# Consequence audit — farm structures, fuel and energy

Structures barn, machine_shed, grain_bin_hopper, fuel_tank, water_system and perimeter_fence, protected cultivation (greenhouse, high_tunnel, nursery, cold_frame) and energy assets (solar, wind, digester, generator): storm/flood damage, shelter loss, spoiled contents, fuel leak/contamination/grade, outage, repair, refusal, ledger and NAV.

Overall verdict: **Partially functional**.

Technical result: **Partially functional — structure, storm/flood, leak-reserve, fire, greenhouse, power and settlement chains are source-verified with live callers.**.

Economic result: **Partially functional — repair, protection, resale, spoilage and energy economics settle once-only; fuel exit-gate refusal and leak cost-posting wiring remain helper-only.**.

Run identity: seeds 1/2/3, ruleset standard, observability full, livestock detail herd, perturbation baseline, difficulty standard, stance pragmatist, horizon 365 days (730 days for year-boundary claims). Runtime NOT re-probed; no tests, lint, typecheck, lat check, full checks or live providers run.

Evidence classes used: **source-verified** (symbol read + caller traced), **committed-artifact** (symbol read, live Night/tool caller confirmed in source), **historical** (prior audit text, not proof). No **runtime-probed** claims in this audit.

| Gate | Result | Key evidence |
|---|---|---|
| Gate 01 | Pass | applyStructureWeatherDamage |
| Gate 02 | Pass | applyStructureConditionWrite |
| Gate 03 | Pass | MAX_STORM_STRUCTURE_DAMAGE_PCT |
| Gate 04 | Pass | failedStorageSpoilageFactor |
| Gate 05 | Pass | STRUCTURE_DAMAGE_EVENT_IDS |
| Gate 06 | Pass | STRUCTURE_DAMAGE_EVENT_IDS |
| Gate 07 | Pass | repairStructureToolEntries |
| Gate 08 | Partially functional | auctionSettlement |
| Gate 09 | Partially functional | postLedgerEntry |
| Gate 10 | Pass (source-only) | createMachinerySystem |

## Documents
- Gates: `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md` in `prompt_results/consequences/equipment/12-farm-structures-fuel-and-energy/`.
- `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md` in the same folder.
