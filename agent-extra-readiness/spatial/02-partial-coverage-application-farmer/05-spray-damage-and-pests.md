# Stage 5 — Spray damage and pests

## Question

Does `sprayDamageForDeposit` burn only the over-sprayed zone, and does pest pressure move to neighbouring zones rather than vanish?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell nutrient and spray health:43-47` says over-rate spray damage is resolved per cell via `sprayDamageForDeposit` and that `spreadPestZoneToZone` moves pest pressure between zones. `lat.md/compliance-trade.md#Application label checks:25-29` makes BUFFER/PHI/REI blocking reasons, and `lat.md/precision-agronomy.md#Pest pressure:31-35` describes pest models feeding yield. `lat.md/engine-support.md#Zone commits and spatial health:55-59` says spatial health readers bound nutrient burn.

## What works

- The damage kernel is correct and local: at-rate (2.5 L/ac vs label max 2.5) → damage 0; 6 L/ac → 0.36; 10 L/ac → cap 0.5; at 2.4× over-rate `sprayOutcomeForCell` reports `damage 0.36` (`p03` `A_sprayDamage`).
- Zone-scoped spray is live through the public dispatcher. `spray_field` with `zone_id Z-01, zone_acres 20, rate_l_ac 6` on a 40-acre field completed; `coverage.doneAcres = 20`; the single Z-01 zone ended with `sprayDamage 0.36`; the zone-application log recorded `depositLPerAcre 6`, `ratePerAcre 6`, `moa herbicide` and PHI/REI timestamps (`p04a-spray.ts` `RESULT`, `p03` `B_zoneSpray`).
- With two distinct plots, only the worked plot burns: over-rate damage 0.36 in `Z-WORK`, 0 in `Z-CLEAN`; spray applications 1 vs 0 (`p03` `B_zoneSpray`).
- Pest spillover moves pressure rather than deleting it: from 0.9 into a neighbour at 0.1, draw 0.01 → 0.105; draw 0.99 → unchanged 0.1 (`p03` `C_pestSpillover`). Both calls are live at `crop-zone-commit.ts:646,655` inside `applySpilloverProducer`, which is invoked after every zoned plant/fertilize/spray/harvest/irrigate/terminate commit (`:215,307,318,369,429,463,669`).

## What is broken or missing for an AI agent

- **Zone spray damage and zone pest pressure never reach crop settlement.** `agronomy.ts` debits `field.sprayDamage` (`:782-788,944`), not `zone.sprayDamage`; `pestLevel`/`diseaseLevel` on zones are read only by `zone-observability.ts:453-470` (alerts) and `field-zones.ts:245-282` (`rollupZoneScalars`, consumed by the descriptive `describeFieldZones`, not production). There is no live reader of zone spray/pest in agronomy, yield, or harvest. So the 0.36 burn is an observable log/alarm value, not a yield penalty.
- **The spillover producer drops the run seed on the primary path.** The ZONE_COMPLETE call site `scheduler/index.ts:472-478` passes only `(deBase, committed, zoneId, completedClock, crops)`; `crop-zone-commit.ts:639` then uses `seed ?? 'farmbench'`, so every seed draws the same spillover sequence. The unzoned fan-out call site (`scheduler/index.ts:1229-1236`) does pass `seed`. This contradicts `lat.md/simulation.md#Determinism` (seed-addressed draws per domain).
- The helper's own cap can hide the effect: `INTER_ZONE_SPILLOVER_CAP = 0.05` and `if (draw > hazard * 10) return to` (`spatial-nutrients-spray-health.ts:1183-1195`), so with moderate draws the neighbour change is zero — as observed for draw 0.99. The agent gets no feedback that spillover was attempted.
- No agent-visible readout distinguishes "burn applied to zone" from "burn logged only": `get_zone_detail` exposes `pestLevel`/`diseaseLevel` but the over-spray damage is only in `zoneApplicationLogs`, which no general tool reads (only `observability-variable-rate.ts:194,286` reads them for VRA plan status).

## Fix

1. Make zone crop quality consume `zone.sprayDamage` and `zone.pestLevel`/`diseaseLevel` in the agronomy/zone tick (or `harvestZone`) so the local burn and spillover change yield and NAV; add a regression test that an over-sprayed zone harvests below a clean zone at the same weather.
2. Pass `context.seed` at `scheduler/index.ts:472-478`, matching the fan-out call site at `:1229-1236`, and include the seed in `applySpilloverProducer`'s key base.
3. Emit a `zone_spillover` log/notice when a draw succeeds, and expose `sprayDamage`/`pestLevel` deltas in `get_zone_detail` so an agent can verify local damage and pest movement.

## Evidence citations

`p03.out` `A_sprayDamage`, `B_zoneSpray`, `C_pestSpillover`; `p04a.out` `RESULT`; `p06.out` call counts for `sprayDamageForDeposit` and `spreadPestZoneToZone`; `src/farmbench/engine/crop-zone-commit.ts:381-429,623-671`; `src/farmbench/engine/scheduler/index.ts:472-478,1229-1236`; `src/farmbench/engine/agronomy.ts:782-788,944`; `lat.md/spatial-internals.md#Cell nutrient and spray health:43-47`, `lat.md/simulation.md#Determinism:19-23`.
