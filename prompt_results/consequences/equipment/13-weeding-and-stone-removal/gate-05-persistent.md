# Gate 5 — Persistent

**Result:** Functional.
**Evidence class:** `source-verified` (no runtime probe; 730-day claim is source-derived, not executed).

## Gate contract fields

| Field | Value |
|---|---|
| Public tool / action | Any read: `get_field_status`, `get_fields`, `get_soil_report`, `get_machinery_status`, `get_observation` |
| Availability predicate | phase `'*'` for the reads |
| Handler | `buildObservation` (`observe.ts:5509`), `weedRiskView` (`registry/observability.ts` ~445-500) |
| Engine mutation | none (persistence is written by the tick systems and completion handlers) |
| Scheduler / Night caller | `agronomy` (`advanceWeedSeedbank`), `machinery` (wear, lay-up, fire, spill), `finance` |
| Persisted state | `field.stoneLoad`, `field.weedSeedbank`, `field.compaction`, `field.deepCompaction`, `field.weedResistance`, `machines[].condition`, `engineHours`, `resaleValueCents`, `inventory` lots |
| Observation / alert | `weed:<field>:seedbank` (persisted, `settlementInput: true`), `weed_projection:<field>:seedbank` (forecast, `settlementInput: false`) |
| Recovery action | none needed for persistence |
| Buyer / disposal gate | n/a |
| Ledger / NAV | none |
| Exact source symbols | `soil.ts#advanceWeedSeedbank` (1263), `#projectWeedSeedbank` (1287), `soil-grading.ts` deep-compaction carry (`DEEP_COMPACTION_CARRYOVER_ID` ~130-210), `invariants-foundation.ts:59`, `invariants.ts:750` (`assertFieldChemicalState`) |
| Evidence class | `source-verified` |

## Persistence evidence

- **No year-boundary reset.** No tick system rewrites `field.stoneLoad`, `field.weedSeedbank`, `field.compaction` or `machines[].condition` to an opening value; the only opening-time writer of `stoneLoad` is `buildStartingState` (`scenario.ts:712`) and the land-auction field builder (`land-auctions.ts:67`). `advanceWeedSeedbank` is monotone within its clamp across year indices; `tillagePolicySettlement` only decays residue and compaction (`tillage-policy.ts:140-163`).
- **Stamps survive.** `field.weedResistance` carries `{factor, mode, sameModeStreak, orderId, machineId, yearIndex, day}` and is invariant-checked for range and mode (`invariants.ts:766-780`). `machine.lastCleanoutDay/YearIndex`, `laidUp`, `layUpYearIndex`, `readyTick`, `outOfService` are absolute ordinals, so they survive the rollover.
- **Debt survives.** `state.upkeep.items` is an append-only ledger; `machineryLedgerDebtPoints` reads the `machinery` category (`machinery-system.ts:2503`).
- **Damaged output survives.** The lot carries `harvestReport.stoneLoad` and the reduced `harvestedQuantity`/`valueCentsPerUnit`; a stored lot keeps those fields until it is consumed.

## Multi-season (730-day) claim, source-only

`projectWeedSeedbank({initial, seasons, escapesPerSeason, controlsPerSeason, coverCrop})` is a pure loop over `advanceWeedSeedbank` (`soil.ts:1287-1338`). With the default 1 escape and 1 control per season, `.15 → .15 + .06 − .01 − .18 = .02` per season (clamped ≥ 0); with 1 escape and 0 controls, `.15 → .21 → .27 …` saturating at 1. The observation alert publishes a 1-season forecast; `get_field_status` publishes a 3-season projection (`registries/observability.ts:490`). Neither is a settlement input.

## Gaps

- Zoned commits overwrite the field seedbank by a multiplicative factor (`zoneFactor(0.5, …)`), which is still persistent; no persistence loss, but the resistance stamp is absent (F-01).
- No invariant bound on `compaction` (F-10).

## Result

Functional: stone load, seedbank, resistance, compaction, wear, debt and damaged output all persist across ticks and the year boundary; no silent reset exists.
