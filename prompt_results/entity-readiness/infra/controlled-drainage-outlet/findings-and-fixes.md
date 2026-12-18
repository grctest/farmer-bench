# Findings and fixes — controlled drainage outlet (infrastructure asset entity)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired positive/negative regression scenario. No Critical or High finding; one engine-level writer defect, one physics/observation divergence, one missing paired economic comparison, and two Low integrity/durability gaps.

| ID | Severity | Status | Title |
|---|---|---|---|
| CD-ENGINE-BLOCK-NOWRITE | Medium | Open (source-verified) | `setDrainageBlocked` returns state unchanged; only the tool layer persists `outletBlocked` |
| CD-RETENTION-DIVERGENCE | Medium | Open (source-verified) | Effective coefficient pins controlled retention to 0.35 while observation/flux ramp to 0.60 |
| CD-NO-COMPARISON | Medium | Open (historical F-D2; unchanged) | No fixed-seed controlled-vs-free yield/work-window/leaching comparison |
| CD-YEAR-SETDAY | Low | Open (source-verified) | `outletSetDay` has no year stamp; retention ramp restarts at the year boundary |
| CD-OUTLET-INVARIANT | Low | Open (source-verified) | `assertDrainageState` does not validate outlet control/set-day/blocked fields |
| CD-BLOWOUT-QUALITY-STALE | Low | Open (source-verified, adjacent) | Blowout-night waterlogging quality reads stale `field.drainage` instead of settled `drainage` |

---

## CD-ENGINE-BLOCK-NOWRITE — Medium

**Claim.** The prompt's *Executed* gate requires `setDrainageBlocked` to write one state-bound field record. It does not.

**Evidence (source-verified).** `src/farmbench/engine/water-operations.ts#setDrainageBlocked:767-790` validates the field and `field.drainage`, then returns `{ok: true, state, data: {... outletBlocked: blocked}}` — the original `state` object, with no `fields` map and no `outletBlocked` stamp. Only `src/farmbench/tools/registry/water-operations.ts:321-333` persists the flag, by calling `src/farmbench/engine/tile-drainage.ts#setOutletBlocked` on `field.drainage`. The tool comment at `:319-320` confirms the split ("`setDrainageBlocked` only locates and validates the field"). Any engine-level caller that trusts `ok: true` sees no effect. The public tool path still works, which is why this is Medium rather than High.

**Fix.** In `src/farmbench/engine/water-operations.ts#setDrainageBlocked`, replace the success return with a `fields.map` that stamps `outletBlocked` onto the bound field's `drainage` (mirroring `setDrainageOutlet` at `:745-763`), then simplify `src/farmbench/tools/registry/water-operations.ts#case 'block'/'unblock'` to return `result.state` directly. Keep `setOutletBlocked` as the pure single writer of the boolean so the write remains idempotent; do not add a second stamp.

**Regression scenarios.**
- Positive: an engine-level `setDrainageBlocked(state, fieldId, true)` returns `state` with that field's `drainage.outletBlocked === true` and `effectiveDrainageCoefficientMmPerDay` reduced to the 0.25 outlet factor.
- Negative: with no tile drainage (`field.drainage === undefined`) the call returns `NOT_FOUND` + `enablingTool: 'install_tile'` and the state is byte-identical; a repeated `true` write does not change state or post cash.

---

## CD-RETENTION-DIVERGENCE — Medium

**Claim.** The coefficient physics and the published readout disagree about how much water a controlled outlet retains.

**Evidence (source-verified).** `src/farmbench/engine/tile-drainage.ts#outletControlFactor:8-18` calls `controlledDrainageRetention(field, currentDay ?? field.outletSetDay ?? 0)`. Its only caller, `effectiveDrainageCoefficientMmPerDay:185-203`, passes no `currentDay`, so `age = outletSetDay - outletSetDay = 0` and retention is always exactly `0.35` — the control factor is always `0.65`. Meanwhile `src/farmbench/engine/water-operations.ts#controlledDrainageRetention` ramps to `0.60` by day `set+25`, and both the agronomy soil-water flux (`src/farmbench/engine/agronomy-field-weather.ts:305-326`) and `get_drainage_status`'s `retentionPct` (`src/farmbench/tools/registry/infrastructure.ts:1005-1007`) use the current-day ramp. An agent reading `retentionPct: 60` alongside a coefficient computed at `0.65` control gets inconsistent guidance. No runtime consequence is claimed — this is an arithmetic divergence proved from source.

**Fix.** Make the coefficient clock-aware at its call sites rather than fabricating a day: add an optional `currentDay` parameter to `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` and thread it through `#outletControlFactor`, and pass `state.clock.day` from `get_drainage_status`, `get_drainage_risk`, `observe-views.ts` and `agronomy.ts`; keep `controlledDrainageRetention` as the single retention authority. Where a pure field-only caller cannot supply a day, document that it intentionally uses the 0.35 floor and label the readout `retentionFloorPct` so the two numbers are not confused.

**Regression scenarios.**
- Positive: at `currentDay = outletSetDay + 30`, `effectiveDrainageCoefficientMmPerDay` reflects `1 - 0.60 = 0.40` control and equals `retentionPct/100` reported by `get_drainage_status`.
- Negative: a free outlet (`outletControl !== 'controlled'`) yields retention 0, control factor 1, and an unchanged coefficient on both paths.

---

## CD-NO-COMPARISON — Medium

**Claim.** The retained-water benefit (yield, work windows) versus its cost (delayed access, leaching) has no paired fixed-seed evidence. This is prompt note F-D2 and remains open.

**Evidence (historical + source-verified).** The prompt records F-D2; current authorities are `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`, `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` and `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`. Source confirms the channels exist, but no fixed-seed controlled-vs-free paired run was executed in this audit (operator forbids tests and dispatcher probes), so no NAV/work-window/leaching delta can be claimed. `computeNav` (`src/farmbench/engine/scoring.ts#computeNav`) has no dedicated outlet bucket; the benefit is indirect through inventory/growing crops.

**Fix.** Add a paired controlled-vs-free lens to the sanctioned fixed-seed harness (the same mechanism used for the 113 published lenses) on a profitable seed, recording yield, tile-driven work-window closures and `nitrateLeachingKgHa` for both arms, with the tile-free arm as a control. Publish the delta under `docs/reference/` per the sanctioned script; do not hand-author a number.

**Regression scenarios.**
- Positive: with tile installed and a wet season, the controlled arm shows a measurable yield/work-window/leaching delta versus free drainage on the chosen seed.
- Negative: with no tile, or a season with no drainage-triggering rain, the paired arms are byte-identical in NAV and work windows.

---

## CD-YEAR-SETDAY — Low

**Claim.** The retention age does not survive the year boundary cleanly.

**Evidence (source-verified).** `src/farmbench/engine/water-operations.ts#setDrainageOutlet:756` stores `outletSetDay: state.clock.day` only. `controlledDrainageRetention` computes `age = currentDay - setDay`; after rollover `currentDay` restarts at 1 while `setDay` can be up to 365, so `age` clamps to 0 and retention falls back to the 0.35 floor until the day number passes the old `setDay` again. The `controlled` mode itself persists (no rollover code clears `outletControl` or `outletSetDay`; `advanceDrainageNight` only decays tile condition on day 1).

**Fix.** Store an absolute ordinal or a year: add `outletSetYearIndex` in `src/farmbench/engine/state/field-state.ts` (module augmentation already present in `water-operations.ts`) and write it in `setDrainageOutlet`; compute `age = (clock.yearIndex - setYear)*365 + (currentDay - setDay)`, clamped at zero, with a backward-compatible fallback to the current behavior when the year stamp is absent.

**Regression scenarios.**
- Positive: a controlled outlet set on day 300 of year 0 is still ramped (not reset to the floor) on day 40 of year 1.
- Negative: a first-season outlet with no year stamp produces byte-identical retention to today's behavior, preserving standard hashes.

---

## CD-OUTLET-INVARIANT — Low

**Claim.** Drainage invariants do not cover the outlet fields they are meant to protect.

**Evidence (source-verified).** `src/farmbench/engine/state/invariants-extra.ts#assertDrainageState:2249-2309` validates acres, wet-spot/waterway fractions, tile design bounds and condition/trafficability bands, but never checks `outletControl ∈ {free, controlled}`, `outletSetDay ∈ [1,365]` or `outletBlocked` being boolean. Tool input is validated upstream, but a corrupted persisted seam could pass the assert and feed `controlledDrainageRetention`/`effectiveDrainageCoefficientMmPerDay`.

**Fix.** Extend `assertDrainageState` in `src/farmbench/engine/state/invariants-extra.ts` with three guards: `outletControl` must be `undefined`, `'free'` or `'controlled'`; `outletSetDay` must be an integer in `1..365` when present; `outletBlocked` must be `undefined` or boolean. Reuse the same constants/enum in `setDrainageOutlet` validation rather than repeating literals.

**Regression scenarios.**
- Positive: a field with `outletControl: 'controlled'`, `outletSetDay: 120`, `outletBlocked: true` passes `assertStateInvariants`.
- Negative: `outletControl: 'bogus'`, `outletSetDay: 900`, or `outletBlocked: 'yes'` throws a `TypeError` before scoring.

---

## CD-BLOWOUT-QUALITY-STALE — Low (adjacent)

**Claim.** On a blowout night, the waterlogging quality factor reads the pre-blowout drainage record.

**Evidence (source-verified).** `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:159-249` may replace `drainage` with `applyTileBlowout(drainage).field` (which clears `outletBlocked` and lowers the coefficient). The soil-water flux at `:309-326` uses the updated `drainage`, and `agronomy.ts:1556` persists it, but the yield-quality factor at `agronomy.ts:1817-1828` calls `drainedWaterloggingFactor(wfps, field.drainage, ...)`, i.e. the original record. A blocked outlet that blows out that night is still charged the blocked coefficient for one settlement. Adjacent to, not central to, the outlet entity.

**Fix.** In `src/farmbench/engine/agronomy.ts:1823-1828`, pass the settled `drainage` (the locally updated variable) instead of `field.drainage` to `drainedWaterloggingFactor`, guarded by `drainage?.tileInstalled === true`.

**Regression scenarios.**
- Positive: on a night where a tile blows out, the same tick's waterlogging quality uses the post-blowout coefficient (`tileBlowout: true`, `outletBlocked: false`).
- Negative: on nights with no blowout, `drainage === field.drainage` and the quality factor is byte-identical.

---

## Resolved since prior audit

Historical leads from the earlier pack in this folder and the prompt's post-remediation notes, re-checked against today's `src/` (all **source-verified**, not re-probed):

- **F-D1 (resolved).** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (`get_drainage_status`, `:956-1039`) now projects `outletControl`, `outletBlocked`, `outletSetDay` and `retentionPct = controlledDrainageRetention(drainage, clock.day) * 100` from the persisted seam; it also publishes `effectiveDrainageMmPerDay` from `effectiveDrainageCoefficientMmPerDay`, `infrastructureServiceFactor` from `drainage.assetServiceFactor`, and `blowoutProbability` from `stormTileBlowoutProbability`. `src/farmbench/engine/observe-views.ts#drainageRetentionReadout:761-775` discloses mode/blocked and names `manage_water_ops` as the enabling tool. The tool-layer block/unblock write is idempotent (`setOutletBlocked` reassigns the same boolean). The prior claim that observation disclosed none of this no longer holds.
- **F-D2 (still open).** No fixed-seed controlled-vs-free comparison; carried forward as `CD-NO-COMPARISON`.
- **Citation correction.** The prior stage-3/verification text cited `water-operations.ts#setOutletBlocked`; the current authority is `src/farmbench/engine/tile-drainage.ts#setOutletBlocked:171-177`. Current citations are corrected in stages 3 and 4 above.
- **Prior stage verdicts.** Stages 1 and 2 remain Fully functional; stage 3 is downgraded to Partially functional because of `CD-ENGINE-BLOCK-NOWRITE`; stage 4 is downgraded to Partially functional because of `CD-RETENTION-DIVERGENCE`; stage 5 remains Partially functional. The prior single-finding list is expanded to six findings with exact file/symbol fixes.

Back to the [pack index](README.md).
