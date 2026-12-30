# 6. System order

Goal: confirm `CANONICAL_SYSTEM_ORDER` is unchanged and no flag adds or drops
a system.

## What works

- `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:26`) is a frozen
  16-name tuple; runtime probe printed the exact documented order:
  `clock, climate, events, scheduler, agronomy, livestock, apiary,
  aquaculture, machinery, labor, markets, supplyShocks, competitors, finance,
  scoring, observation`.
- `runTick` (`tick.ts:83`) calls `assertSameSystemSet` when `expected` is
  supplied, then `validateSystemOrder`; `assertSameSystemSet` (line 131)
  throws on any missing or extra name. Runtime probe confirmed a deliberately
  empty system list throws:
  `tick systems must match the expected set exactly; missing [...]`.
- `createStandardSystems` produced the identical name list for default,
  `gridEnabled:false`, `cellM:5` and `zonesEnabled:false` configs. The session
  assembled 13 physics systems (`climate, events, scheduler, agronomy,
  livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks,
  competitors, finance`) for every config.
- `catalogSystemOptions` (`src/farmbench/engine/systems.ts:85`) takes
  `_rulesetId` and `_runConfig` but does not read them, so no config value can
  change the assembled set.

## Note

- The system-set assertion is name-only, so a configuration difference that
  changes a system's behaviour (e.g. a label policy or feature flag) is not
  detected by `assertSameSystemSet`. That is by design per
  `lat.md/design-decisions.md#Comparability contracts`, but it means the
  system-order gate alone cannot catch a physics-affecting spatial override;
  that must come from the resolved config contract.
- No flag adds or drops a system. PASS.
