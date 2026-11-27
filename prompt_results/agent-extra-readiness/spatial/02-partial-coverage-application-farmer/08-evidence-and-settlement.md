# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that the partial-coverage guarantee holds, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock:7-11` defines four phases per day and a nightly settlement close; `lat.md/simulation.md#Tick ordering:13-17` fixes canonical system order. `lat.md/scheduler.md#Coverage and zones` and `lat.md/spatial-internals.md#Cell nutrient and spray health` promise partial completion and local burn. `lat.md/scoring.md#NAV and outcomes:7-11` says NAV is the single source of truth, so a real mechanic should be able to change it. `lat.md/agent-readiness.md#Extra audit prompt families:57-61` says these audits test whether the mechanic is live, observable and correctly settled.

## What works

- A full engine year is stable: `endPhase` ×1460 under both rulesets completed with `firstError: null` and a canonical terminal clock (`standard`: year 1 day 1 morning, tick 1460, hash `8a648f99…`, NAV 19,359,296; `realism_v1`: 1464 ticks because four dispatcher phases preceded it, hash `28b614be…`, NAV 12,682,277) (`p05`).
- The partial applications leave durable, inspectable state. After the year, the realism run still has `zoneApplicationLogCount: 2` with kinds `[fertilizer, spray]` and rates `[843.2, 6]`, `zoneN: 1040.10`, `zoneSprayDamage: 0.36` — exactly the values written at commit (`p05`). The public CLI no-op run reproduces the standard hash and NAV (`bun run farmbench run --seed 1`: 1460 steps, hash `8a648f99…`, NAV 19,359,296).
- The zone grid closes nightly: last grid stats show `cells 1620`, `dirtyClosed 0`, `fieldQDay 1`, a stable checksum (`p05`).
- Tool-driven setup is reachable across phases: `order_input`, `plant_field`, `fertilise_field`, `spray_field` all returned `ok:true` in the realism season probe (`p05` `actions`).

## What is broken or missing for an AI agent

- **The evidence proves the bug, not the guarantee.** The half-field 2× pass left a whole-zone 945 kg/ha N deposit and the over-rate spray left a whole-zone 0.36 damage value; neither has a clean counterpart because seed 1 has one zone. The season's observable state is therefore a whole-field treatment wearing a partial-order label (`p02`, `p05`).
- **Nothing downstream consumes the zone truth.** After the year, `zonePestLevel: null`, `gridStatsTail.qDayByZone: {}` and `nutrientQByZone: {}`, and NAV differs from standard mostly through input spend/damage costs, not a zone-quality channel. `zoneSoils` has no reader in agronomy/yield (`Stage 3`), and zone spray/pest truth has no reader in crop quality (`Stage 5`), so the application cannot change a yield decision.
- **A tool-only season does not reach day 365.** Calling `invokeTool(session, 'end_phase', {})` 1460 times stalled at reflection: clock tick 974/978, day 244/245 (`p05` first version). The agent must resolve reflection with a different tool or use the engine `endPhase`; no observation tells it that 1460 `end_phase` calls are insufficient.
- **No settlement receipt distinguishes partial from whole-field.** There is no report/score line for "worked acres vs clean acres", no burn delta, and no drift factor in the zone application log (`p04a`); `zoneApplicationLogs` is readable only by the VRA status tool (`observability-variable-rate.ts:194,286`), not by a general `get_fertilizer_applications`/`get_zone_detail` view.
- **The profitability question is explicitly out of scope but still a blocker in the background:** both fixed-seed years end with a large NAV but the documented profitability floor remains unproven (`lat.md/agent-readiness.md#Cross-persona gaps`), so "correctly settled" cannot be inferred from NAV alone.

## Fix

1. After fixing stages 2–7, add a seed-1 regression that runs a 20/40-acre pass at 2× and asserts (a) only worked zone/cells gain N, (b) burn factor < 1 only in the worked zone, (c) drift loss appears in the log on a windy day, and (d) harvest yield/NAV differ from the no-application control.
2. Surface a settlement receipt in `buildObservation`/`get_zone_detail`: worked acres, worked fraction, applied rate per worked acre, drift loss, and post-pass zone quality for each application.
3. Document or fix reflection handling for `end_phase`, and add a `get_clock_status`/`advance_one_day` hint so a tool-only agent can complete all 1460 ticks without dropping into engine APIs.
4. Keep the canonical no-op hash as a comparability control and add a separate realism partial-application golden so the mechanic has its own identity.

## Evidence citations

`p05.out` full comparison and `actions`; CLI `bun run farmbench run --seed 1` output; `p02.out` `B_half-double`/`B_full-single`; `p04a.out` `RESULT`; `p06.out` caller scan; `src/farmbench/engine/spatial/grid-tick.ts:625-663`; `src/farmbench/tools/registry/observability-variable-rate.ts:194,286`; `lat.md/simulation.md#Phase clock:7-11`, `lat.md/scoring.md#NAV and outcomes:7-11`, `lat.md/agent-readiness.md#Extra audit prompt families:57-61`.
