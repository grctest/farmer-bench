# Stage 3 — Nectar desiccation (drought-heat-at-bloom)

**Status: working but under-calibrated.** Drought genuinely cuts honey gain, but not to near zero.

## Design intent

Prompt §3.3 asks whether a dry regime cuts honey gain to near zero; §4 requires checking that drought zeroing of nectar/forage reaches apiary honey.

## What works

- `createApiarySystem` derives `droughtSeverity` from (a) an active `drought` event → 0.8, (b) `state.climate.regime.kind === 'drought'` → 0.6, or (c) a dry streak ≥14 days → up to 0.7 (`src/farmbench/engine/bees.ts:767-777`). The drought event is real (`catalog/data/events/events.json:4-12`, 12% annual probability, 28 ticks).
- `droughtSeverity` is passed to `forageIndex` (`bees.ts:939-947`), which multiplies by `droughtDesiccationFactor` (`apiary-quality.ts:102-105, 395`) and thereby scales daily honey gain in `updateColony` (`:949-974`).
- Contract settlement passes the same severity (`bees.ts:1325-1333`), so drought reduces pollination fee income too.

## What is broken / missing

- `droughtDesiccationFactor` has a `0.3` floor: severity 0.8 → 0.44, severity 0.6 → 0.58. Honey gain falls by roughly half, not "near zero"; there is no drought path that zeroes nectar.
- The regime path (0.6) is weaker than the event path (0.8), so a seed-1 drought *year* is milder than a drought *event*.
- `manageBeesForage` (advisory) drops `droughtSeverity` entirely (`registry-livestock-bees-actions.ts:1348-1352`), so the agent cannot see the applied desiccation in the forage read.

## How to fix

Lower the desiccation floor (e.g. 0.05–0.1) and/or raise regime severity to match event severity, and pass `droughtSeverity` into the advisory forage helper so the agent sees the same factor the tick applies.
