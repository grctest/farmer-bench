# Stage 5 — Cold chain: tank ticks, temperature modelling and dump notices

## Intended behavior (lat.md)

`lat.md/livestock.md#Dairy and processing`: "`dairyTankTick` tracks tank temperature and `tankDumpNotice` flags a failed cold chain." `dairy-operations.ts` documents a graded cold chain: safe at <=4 C, graded dump between 4 and 9 C, full dump at >=9 C, 3 C target, 3 C/tick warming during a cooler failure and 1.5 C/tick recovery afterward, with ambient from weather. `lat.md/events-markets.md#Events` and `lat.md/labour` (via `resolve_night_emergency`) describe incident pressure; `lat.md/compliance-trade.md#Food safety` covers sale-side rejection. The persona keeps the bulk tank cold so no load is dumped.

## What works now

- `dairyTankTick` (`src/farmbench/engine/dairy-operations.ts:143-157`) is called every Night tick with `priorTankTempC: herd.tankTempC` and `ambientC: runWx.tMaxC` (`src/farmbench/engine/livestock-tick.ts:734-741`). It returns a persisted `tankTempC` and `dumpShare`; `tankDumpShare` (`dairy-operations.ts:117-130`) grades 0 -> 1 across 4-9 C.
- The graded share reaches production: at `dumpShare >= 1` the tick sets `productUnitsPerHead = 0` (`livestock-tick.ts:795-810`), so a fully warm tank produces no saleable milk; partial warm shares feed the milk amount calculation.
- `tankDumpNotice` (`dairy-operations.ts:171-190`) emits `COOLER_FAILURE` or `WARM_TANK` at Night with a unique notice id (`livestock-tick.ts:886-900`).
- Settlement applies `milkSpoilageShare(tankTempC, hoursUncollected * 24)` once (`registry-livestock-sales.ts:569-599`), so warm held milk is haircut even when collect succeeded.
- `get_herd_status` exposes `tankTempC` (`tools/registry/foundation.ts:197`). Probe: tank held at 3 C for all 365 simulated days; no cooler event was drawn on seed 1, so no dump occurred.

## What is broken or missing now

**M7 — The agent has no way to keep the tank cold.** `coolerFailure` is derived from an active `cooler_failure` event (`src/farmbench/engine/livestock.ts:326-328`), not from any player action. No public tool writes `herd.tankTempC` or clears the event: the `tankTempC` argument on collect/sell (`registry-livestock.ts:702-705`, `registry-livestock-sales.ts:406-409,569-578`) is a caller-supplied "hand thermometer" override used only for the gate result, never persisted. Recovery is automatic at 1.5 C/tick after the event ends. The persona's core promise — "keeping the bulk tank cold so no load is ever dumped" — is therefore not an actionable strategy; it is luck plus the generic `resolve_night_emergency` labour tool (`tools/registry/labor.ts:1066,1229`) that can cover the loss from a roster.

**M7 residual — Warm-only observation alerts are suppressed.** `buildObservation` (`observe.ts:1786-1805`) calls `tankDumpNotice` with `dumpShare: 0` and checks only notices with code `COOLER_FAILURE` and `notice.day === clock.day`. When the event ends but the tank remains warm, the Night tick emits a `WARM_TANK` notice and continues to dump milk, yet observation sees `coolerFailure = false` and `dumpShare = 0` -> `tankDumpNotice` returns `null`, so **no alert fires**. The agent can lose partial loads with no prompt-level warning.

**M1 (adjacent)** — The only way to mint a processor-ready raw milk lot (`unit:'kg'`) crashes the season, so the cold-chain/processor combination cannot be tested end-to-end.

**Coverage gap.** No probe could exercise a real dump: seed 1 generated no `cooler_failure` event in 365 days. `events-breadth.ts:36` publishes a `cooler_failure` severity band and `labour-management.ts:159-170` prices night emergency cover, but neither is reachable from a public tool that forces the event, so the graded dump mechanic is verified by code inspection only, not by the fixed-seed run.

## Exact fixes

1. Add a priced `manage_dairy` (or extend `manage_livestock`) action such as `service_cooler` / `check_tank` that writes `herd.tankTempC` toward target and/or shortens a `coolerFailure` event, so tank discipline is an agent decision. Gate it on power and a serviced asset where appropriate.
2. In `buildObservation` (`observe.ts:1786-1805`), pass the real graded `tankDumpShare(herd.tankTempC ?? 3)` as `dumpShare` and accept both `COOLER_FAILURE` and `WARM_TANK` notices, so warm-only nights raise a high-severity alert naming the service action.
3. Make the `tankTempC` caller override update the persisted herd state (with an audit note) or rename it to `observedTankTempC` so agents do not mistake a thermometer reading for a cooling action.
4. Add a determinism-safe probe hook or scenario pack that stages a `cooler_failure` event on seed 1, and assert the graded dump share, the WARM_TANK notice, and the settlement spoilage haircut in a regression test.
