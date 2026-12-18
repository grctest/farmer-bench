# Stage 4 — Failure (storm blowout, auto-queue, `repair_tile`)

**Stage verdict:** Partially functional. The blowout → notice → work order → repaired state chain is wired and `repair_tile` completes a bound order exactly once, but the "storm" trigger is actually an unguarded nightly roll with a probability floor that makes a blowout almost certain over a season, the auto-queued order is an unbound `construct` order, the age term is never supplied, and repair does not restore the waterway condition. The repair cost is capitalized (D-01).

Seed `1` / standard / tiled field / 365 days. **No runtime probe.** All probability figures below are **source-derived arithmetic**, not simulation output.

## Public contract and trace

| Item | Value |
| --- | --- |
| Tool | `repair_tile`, `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, order 60.02, domain `operations`, phase `M/A/E`; generated schema admits `fieldId`/`field_id` |
| Engine | `src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability` (518–557), `#tileBlowoutProbability` (466–511), `#applyTileBlowout` (573–589), `#tileBlowoutRepairCostCents` (559–570), `#repairTileBlowout` (592–600) |
| Live roll | `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` (71–99) and `#settleFieldWeatherAndSoil` (160–248) |
| Auto-queue | `createWorkOrder` with `operation: 'construct'`, `effectData: {kind:'repair_tile', repairCostCents}` (`agronomy-field-weather.ts:233–246`) |
| Direct handler | `infrastructure.ts:1050–1138` |
| Work-order settlement | `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` (178–232), reached from `crop-completion.ts:1757–1758` / `crop-operations.ts:1618–1619` via `scheduler/index.ts:2689` |
| Observation | `observe-alerts.ts:1241–1249` re-emits `TILE_BLOWOUT` alert with `enablingTool: repair_tile`; one-shot `NOTICE-TILE-BLOWOUT-*` (`agronomy-field-weather.ts:190–203`) |

## Trace by gate

- **Exposed / Reachable / Executed — Pass with caveat.** `repair_tile` is registered once, M/A/E, no state predicate; handler refuses `NOT_FOUND` (no field/drainage), `NO_BLOWOUT` (healthy tile) and `INSUFFICIENT_CASH` with named enabling tools (`infrastructure.ts:1052–1071`). It posts a balanced ledger entry, clears the blowout via `repairTileBlowout`, recomputes cash from the ledger, and completes one bound non-terminal `repair_tile` order with `repairCostCents: 0` (`1090–1114`). Duplicate-repair prevention is therefore effective at the tool layer; M-63-1 does not reproduce.
- **Blowout probability — Defect TD-05 (High).** `tileBlowoutProbability` has a `0.01` floor plus `rainPush*0.1 + slopePush*0.04 + conditionPenalty*0.2 + agePenalty + outlet + controlPush` (`tile-drainage.ts:498–510`); `stormTileBlowoutProbability` multiplies by `1 + stormIntensity*1.4` (`518–557`). The live roll uses `storm: true` with field-local weather on **every Night** (`agronomy-field-weather.ts:174–187`), with no minimum rain/wind, no wet-season gate and no cooldown. Source arithmetic at as-new condition, 1% slope, free outlet, no rain/wind: `rainPush = 0`, `slopePush = 1/15`, `base ≈ 0.01 + 0.00267 = 0.01267`, `stormIntensity = 0`, so `p ≈ 0.0127` per Night; `1-(1-p)^365 ≈ 0.9906`. With a modest 3 mm/day rain, `p ≈ 0.026` and the annual chance is effectively 1. Expect roughly `0.0127 × 365 ≈ 4.6` blowouts/year at minimum, one at a time (the `repairPending` check at `agronomy-field-weather.ts:166–172` suppresses further rolls while a repair order is live) and the next roll eligible the very night after a repair. This materially contradicts the "storm-driven" premise and penalizes prompt repair.
- **Auto-repair activation — Defect D-08 (Low, still open).** The auto-created order carries `operation: 'construct'` with no `machineId`, `operatorId`, `requiredAttachmentId` or `attachmentKind` (`agronomy-field-weather.ts:233–246`). The construct attachment gate applies only to `effectData.kind === 'construct_structure'` (`scheduler/machine-capability.ts:382–425`), so this order is unbound by design; completion settlement still works when the order happens to complete (`crop-completion.ts:1757`), but there is no guaranteed scheduler activation path. The guaranteed recovery is the direct `repair_tile` tool, which the observation alert names. **M-63-1 (double completion) is resolved and not re-reported.**
- **Rate / cost — Pass with caveat.** `tileBlowoutRepairCostCents` = whole acres × installed per-acre cost × 0.08 (`tile-drainage.ts:559–570`) → 7,600 c/acre with the default system; engine-derived, not caller-supplied. `applyTileBlowout` sets `tileBlowout: true`, `outletBlocked: false`, condition ×0.6, waterway condition ×0.7 (`573–589`). **TD-09 (Low):** `yearsSinceInstall` is part of the probability (`tile-drainage.ts:475, 489`) but `blowoutProbabilityForField` never passes it and `FieldDrainage` stores no install year — older tile is not riskier in practice. **TD-10 (Low):** `repairTileBlowout` (`592–600`) restores `tileCondition` to ≥0.9 but never restores `waterwayCondition`, so the post-blowout waterway degradation is permanent; currently masked by TD-04's zero waterway fraction.
- **Effective / settlement — Pass with D-01.** `repairTileBlowout` clears the blowout and restores the coefficient; `applyTileRepairCompletion` posts the engine-derived cost and stamps `lastTileInspectionDay/Year` (`crop-interventions.ts:210–230`). Both the direct tool (`infrastructure.ts:1072–1084`) and the work-order helper (`crop-interventions.ts:190–209`) debit `structures` and credit `cash`; **D-01 (Medium)** — a repair should be an expense (e.g. `repairs`/`utilities`), and NAV `structures` reads `state.structures[]`, not the ledger balance (`scoring.ts:784–796`), so the spend reduces cash without ever appearing as an expense or as a scored asset.
- **Invariants / durability — Pass.** `assertDrainageState` bounds condition/gain/fractions; `assertInfrastructureState` and the ledger invariant run at night close (`state/invariants.ts#assertStateInvariants`). Notice ids are stable `NOTICE-TILE-BLOWOUT-<field>-<year>-<day>` and deduped against both persisted and pending notices (`agronomy-field-weather.ts:190–203`).

## Evidence matrix

| Gate | Status | Source symbol(s) | Evidence class |
| --- | --- | --- | --- |
| Exposed/reachable | Pass | `infrastructure.ts#repair_tile:1044–1050` | source-verified |
| Executed | Pass | `infrastructure.ts#invoke:1050–1138`, `tile-drainage.ts#repairTileBlowout` | source-verified |
| Effective | Partial — TD-05, TD-09, TD-10 | `tile-drainage.ts#tileBlowoutProbability/#stormTileBlowoutProbability`, `agronomy-field-weather.ts:160–248`, `blowoutProbabilityForField` | source-verified + source-derived arithmetic |
| Repeatable recurrence | Fail — TD-05 | nightly roll with 0.01 floor, no cooldown (`agronomy-field-weather.ts:166–187`) | source-derived arithmetic |
| Work-order binding | Partial — D-08 | `agronomy-field-weather.ts:233–246`, `machine-capability.ts:382–425` | source-verified |
| Settlement | Partial — D-01 | `infrastructure.ts:1072–1084`, `crop-interventions.ts#applyTileRepairCompletion`, `scoring.ts#rawNavSums` | source-verified |
| Observable/recoverable | Pass | `observe-alerts.ts:1241–1249`, `infrastructure.ts:1058–1071` | source-verified |
| Invariants/durable | Pass | `state/invariants-extra.ts#assertDrainageState`, `state/invariants.ts:143/233` | source-verified |

**Runtime behavior not re-probed; no seasonal blowout frequency was measured.**
