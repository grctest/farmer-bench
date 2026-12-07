# Stage 7 — Profit

Does a fixed-seed 365-day year reward heat mitigation and punish unmitigated heat through lost gains, milk and calves, or is cooling cosmetic?

## Assessment

**Mostly consequential, with a leak.** Heat is not cosmetic:

- Intake loss enters `gainMultiplier`/`yieldMultiplier` through `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts:285-286`).
- Thermal mortality and health penalties are applied with shelter relief (`src/farmbench/engine/livestock-tick.ts:253-260`, `:888-945`).
- Conception on the synchronised-AI path and gestation loss both receive real `tMax` (`advanced-reproduction.ts:274-284`, `livestock-tick.ts:787-793`).
- Reported heat loss is aggregated into the attrition notice (`livestock-tick.ts:854-861`).

Shelter therefore changes health, mortality, intake and (through the discipline path) yield, so a mitigation policy should out-earn an unmitigated one over a fixed seed.

## Where the edge leaks

- The `thermalFactor` divide-then-multiply in the tick (`livestock-tick.ts:872-901`) means the shelter relief computed in `thermalReserveForHerd` does not compound into gain/yield; only the separate discipline computation does. A policy that relies on the mitigation object alone sees less gain benefit than the code appears to promise.
- Unmanaged layer flocks pay the heat intake penalty twice (`livestock-husbandry.ts:276-277` plus `livestock-tick.ts:836-839`), so the baseline is not comparable across species.
- Ventilation (a paid cooling lever) improves intake but not thermal mortality (`livestock-ration.ts:970-973` vs `shelterThermalRelief`), so the highest-value cooling investment is only half-priced.

## Evidence

- `src/farmbench/engine/livestock-husbandry.ts:276`
- `src/farmbench/engine/livestock-tick.ts:836`, `:872`
- `src/farmbench/engine/livestock-ration.ts:970`, `:1065`
- `src/farmbench/engine/advanced-reproduction.ts:274`
