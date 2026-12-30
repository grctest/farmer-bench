# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/51-grain-bin-dust-fire-farmer.md`.
Evidence class: `source-verified` + `runtime-probed` (seed 1; see the `probes/` outputs).
Severity-ranked, highest first.

## F-01 — Critical — Drying/aerating a wet lot crashes on the wet-clock clear

**What happens.** `manage_storage action=dry` (and `aerate`) on a lot carrying
`wetHoldingHours`/`wetHoldingLimitHours` returns
`VALIDATION_ERROR / INVARIANT_VIOLATION: Canonical JSON does not allow values of type undefined`.
The lot is unchanged. This is the only remedy for the prompt's wet-grain mycotoxin risk, and
every harvested above-safe-moisture lot carries the clock
(`crop-completion-harvest.ts` → `withWetHoldingClockAtHarvest`).

**Evidence.** `probes/probe-spoilage-mycotoxin.seed1.out` (`dryingClearsWetClock`) and
`probes/probe-profit.seed1.out` (`dryAtHarvest` = 1× `VALIDATION_ERROR`, `weatherAeration` =
109× `VALIDATION_ERROR`).

**Root cause.** `src/farmbench/engine/drying.ts#clearWetClockIfDry` (line 494) returns an
object with explicit `wetHoldingHours: undefined, wetHoldingLimitHours: undefined`
properties. The dispatcher's canonical JSON serializer rejects explicit `undefined` values.

**Fix (file/symbol).** In `src/farmbench/engine/drying.ts#clearWetClockIfDry`, omit the keys
instead of assigning `undefined`:

```ts
const {
  wetHoldingHours: _wetHoldingHours,
  wetHoldingLimitHours: _wetHoldingLimitHours,
  ...rest
} = lot;
return rest as T;
```

This fixes all callers at once: `dryGrainLot` (drying.ts:941), `aerateGrainLot`
(drying.ts:2544), `automation-effects.ts` (714, 769).

**Regression check.** Re-run `probes/probe-spoilage-mycotoxin.seed1.ts`: `dryingClearsWetClock`
should be `OK` with `wetHoldingHours: null`; `probes/probe-profit.seed1.ts` `dryAtHarvest`
should match `dryNoWetClock` (+28,265c).

## F-02 — Critical — `manage_storage enter_bin` refusals return an unregistered result code

**What happens.** Every confined-space or dust-load refusal from
`manage_storage action=enter_bin` is turned into `HARNESS_ERROR`:

```json
{"tool":"manage_storage","message":"tool manage_storage returned unregistered result code STORAGE_ENTRY_REFUSED","harness":true}
```

No `binEntries` row and no durable denial notice are produced, so the unsafe-entry block is not
logged on this surface.

**Evidence.** `probes/probe-entry-gating.seed1.out` — `entryWithoutPpe`, `dustLoadRefusalDualSurface.manageStorage`,
`lowOxygenProbe`.

**Root cause.** `src/farmbench/engine/infrastructure-assets.ts#STORAGE_ENTRY_REFUSED_CODE`
(line 2212) is returned from `authorizeStorageEntry` (line 2335) via
`src/farmbench/tools/registry/storage.ts#enterBin` (line 1034), but is absent from
`src/farmbench/tools/tool-codes.ts` (`HANDLER_RESULT_CODES`/`TOOL_RESULT_CODES`). The
dispatcher rejects unknown codes at `src/farmbench/runner/dispatcher.ts:1615`.

**Fix (file/symbol).**
1. Add `'STORAGE_ENTRY_REFUSED'` to `HANDLER_RESULT_CODES` (or `TOOL_RESULT_CODES`) in
   `src/farmbench/tools/tool-codes.ts`; or map the refusal in `storage.ts#enterBin` to
   `PRECONDITION_FAILED` with the same `reasons` and `dustLoadPct`.
2. In the same branch, call `recordBinEntry` with `allowed: false` and the reasons, and emit
   the `BIN_ENTRY_DENIED` notice, so the `manage_storage` surface matches `bin_entry`.

**Regression check.** `probes/probe-entry-gating.seed1.ts` `entryWithoutPpe` must become
`ENTRY_DENIED` with a `BIN_ENTRY_DENIED` notice and a `binEntries` row.

## F-03 — High — `bin_entry` bypasses the storage dust-load refusal gate

**What happens.** With a 22% / 48-wet-hour lot (dust load 63 ≥ 60), `manage_storage enter_bin`
refuses (currently as F-02's harness error) while `bin_entry` returns `OK`, sets
`allowed: true` and books the 60,000c `smoke_damaged` loss. The comment in `storage.ts` says
the dust gate is "authoritative for every bin entry, not just the surface that happens to
call it", but only `manage_storage` calls it.

**Evidence.** `probes/probe-entry-gating.seed1.out` → `dustLoadRefusalDualSurface`.

**Fix (file/symbol).** In `src/farmbench/tools/registry/operations.ts` `bin_entry` handler
(line 727), mirror the `storage.ts#enterBin` block: when the lot has `storageStructureId`,
call `authorizeStorageEntry` and return its refusal before `performBinEntry` (better:
extract a shared `gateAndPerformBinEntry` helper used by both handlers, so the two surfaces
cannot drift).

## F-04 — Medium — Observation's dust-fire score uses air temperature, not grain temperature

**What happens.** `get_observation.infrastructure.binDustRisk` calls
`binDustFireRisk(lot, weatherView.tMaxC, weatherView.relativeHumidityPct)`, while
`get_bin_safety_status` and both entry tools use
`lot.grainTemperatureC ?? air.airTemperatureC`. On the same 22%/30 °C/48 h lot, the
observation reports 27.38 (no advisory) against the entry tool's 100 (`lossRisk: true`).

**Evidence.** `probes/probe-orientation-risk.seed1.out` — `observation.binDustRisk` vs
`binSafetyStatus.lots`.

**Fix (file/symbol).** In `src/farmbench/engine/observe-views.ts#projectInfrastructureView`
(`binDustRisk` at line 4214), use the lot's recorded atmosphere when present and include the
`lossRisk` threshold:

```ts
const riskIndex = binDustFireRisk(
  lot,
  lot.grainTemperatureC ?? weatherView.tMaxC,
  lot.grainHumidityPct ?? weatherView.relativeHumidityPct,
);
return { lotId: lot.id, riskIndex, advisory: riskIndex > 40, lossRisk: riskIndex > 60 };
```

## F-05 — Medium — No writer for the persisted oxygen probe

**What happens.** `resolveBinEntrySafety` reads
`state.extendedSystems.binEntrySafety.oxygenPct`, but nothing in `src/` writes it. Every
real run reports `oxygenSource: "engine_safe_air_default"` and the oxygen below-19.5% refusal
is unreachable.

**Evidence.** `probes/probe-orientation-risk.seed1.out` (`entrySafety.oxygenSource`) and
`probes/probe-entry-gating.seed1.out` (`lowOxygenProbe` requires hand-authored state).

**Fix (file/symbol).** Add a priced probe writer (e.g. `manage_storage action=probe_bin` or a
`bin_atmosphere_probe` tool) that evaluates the bin atmosphere and writes
`extendedSystems.binEntrySafety.oxygenPct` (and optionally `grainHumidityPct`). Do not accept a
caller-supplied oxygen value (the current caller-ignored design is correct).

## F-06 — Medium — Dust load is not observable before an action

**What happens.** `storageDustStatus` / `storageDustLoadPct` are only consumed by
`cleanStorageStructure` and the Night tail; no read-only tool publishes `dustLoadPct`,
`advisory` or `refusal`. The agent only learns of a problem from a `STORAGE_DUST_WARNING`
notice (at ≥ 40) or a failed entry.

**Evidence.** Source: `rg storageDustStatus` → only `storage.ts:1122` and the Night tail;
`get_observation.storage.structures` has no dust field. Probe: entry at dust load 63.

**Fix (file/symbol).** Add `dustLoadPct` (and `advisory`/`refusal`) to the structure rows in
`src/farmbench/tools/registry/infrastructure.ts#get_bin_safety_status` and in
`src/farmbench/engine/observe-views.ts#projectInfrastructureView` (storage structures).

## F-07 — Low — `nextDaySpoilagePct` is reported for dry lots

**What happens.** `grainStorageRiskReadout` (`src/farmbench/engine/drying.ts`, line 1859)
computes `wetBinSpoilageBu(lot.quantity, 24, ...)` with no moisture or wet-clock gate. The
probe returns `nextDaySpoilagePct: 3` for both the 22% wet lot and the 14% dry lot.

**Evidence.** `probes/probe-spoilage-mycotoxin.seed1.out` (`beforeStorage`).

**Fix (file/symbol).** Gate on `lot.wetHoldingLimitHours !== undefined` (or
`moisturePct > safeMaxPct`) and return 0 otherwise; also use the actual night window (9 h in
the market pass) rather than 24 h, or rename the field to make the 24 h basis explicit.

## F-08 — Low — Value loss exceeds the published 10% share

**What happens.** `recordBinEntry` sets `BIN_DUST_FIRE_LOSS_SHARE = 0.1` ("share of lot value
lost") but charges `round(value * 0.10) + quantityLoss * unitValue`. With 2% of bushels
removed, the probe's 500,000c lot loses 60,000c (12%). The constant comment and the effective
loss disagree.

**Evidence.** `probes/probe-entry-gating.seed1.out` `staffedEnterHighRisk` (500,000 →
440,000, 1000 → 980 bu).

**Fix (file/symbol).** Either document the 12% total in
`src/farmbench/engine/bin-entry.ts#BIN_DUST_FIRE_LOSS_SHARE` (and the `lat.md` wording), or
compute one total loss equal to 10% of value and allocate the physical quantity removal from
that same budget.

## F-09 — Info — No seeded Night dust-fire event for a hot bin

**What happens.** `applyStorageExplosion` is seeded (7 events in the 365-day probe), but it is
triggered only by `storageDustLoadPct` ≥ 60, which requires a wet lot in a structure; there is
no per-night `binDustFireRisk` event. The shipped prompt's "hot humid grain" therefore creates
loss only through an agent-chosen (or forced) `enter_bin`.

**Evidence.** `probes/probe-spoilage-mycotoxin.seed1.out` `seededDustExplosionScan`
(days 21, 118, 171, 210, 232, 234, 350); source shows no other `binDustFireRisk` consumer at
Night.

**Fix (file/symbol).** If the benchmark intends a Night dust-fire risk for hot bins, add a
seeded draw in `applyStorageCombustionNight`
(`src/farmbench/engine/infrastructure-assets.ts:3072`) keyed to `binDustFireRisk > 60`,
calling the same `recordBinEntry` loss builder. Otherwise, document in
`lat.md/environmental-systems.md#Worker safety` that the only dust/fire loss is the entry
hazard plus the dust-load explosion.

## Notes

- Prior report contents were replaced; findings are re-derived from the current tree plus the
  probes in this directory.
- Fixes target only files cited above; no `src/` changes were made in this audit.


## Implementation status

All nine findings are implemented at the root cause in the current tree and covered by a
targeted unit test (`tests/unit/grain-bin-dust-fire.test.ts`) plus the fixed-seed probes.

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `src/farmbench/engine/drying.ts#clearWetClockIfDry` (omits `wetHoldingHours`/`wetHoldingLimitHours` via destructuring) | `bun test tests/unit/grain-bin-dust-fire.test.ts` F-01; `probe-spoilage-mycotoxin` `dryCode: OK`, `afterDry.moisturePct: 15`; `probe-profit` `dryAtHarvest = 30,344c` matching `dryNoWetClock` |
| F-02 | Critical | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (registers `STORAGE_ENTRY_REFUSED` in literal list + `DOMAIN_REJECTION_CODES`); `src/farmbench/engine/bin-entry.ts#gateAndPerformBinEntry`, `appendBinEntryDeniedNotice`; `src/farmbench/tools/registry/storage.ts#enterBin` | `bun test …` F-02; `probe-entry-gating` `entryWithoutPpe` `code: ENTRY_DENIED`, `binEntries` row `allowed: false`, `BIN_ENTRY_DENIED` notice |
| F-03 | High | Implemented and verified | `src/farmbench/engine/bin-entry.ts#gateAndPerformBinEntry` (shared by both surfaces); `src/farmbench/tools/registry/operations.ts` `bin_entry`; `storage.ts#enterBin` | `bun test …` F-03; `probe-entry-gating` `dustLoadRefusalDualSurface`: both `manage_storage` and `bin_entry` `ENTRY_DENIED`, lot unchanged at 1,000 bu / 500,000c |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts#projectInfrastructureView` (grain temp/humidity, `lossRisk`); `src/farmbench/engine/observe.ts` (`binDustRisk` type) | `bun test …` F-04/F-06; `probe-orientation-risk` observation `binDustRisk` 44.16 / 100 matching `get_bin_safety_status` |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/bin-entry.ts#probeBinAtmosphere`, `BIN_ATMOSPHERE_PROBE_COST_CENTS`; `src/farmbench/tools/registry/storage.ts` `manage_storage action=probe_bin` | `bun test …` F-05 (`oxygenSource: persisted_probe`, `< 19.5`); `probe-entry-gating` `lowOxygenProbe` reasons include `oxygen below 19.5%` |
| F-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts` `get_bin_safety_status` (`dustLoadPct`, `dustAdvisory`, `dustRefusal`); `src/farmbench/engine/observe-views.ts` storage structure rows; `src/farmbench/engine/observe.ts` types | `bun test …` F-04/F-06 (`dustLoadPct: 63`); `probe-entry-gating` `staffedEnterLowRisk` publishes `dustLoadPct: 48` |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` (wet-clock gate + `wetBinNightHours`), `wetBinNightHours` accepts a structural pick | `bun test …` F-07; `probe-spoilage-mycotoxin` `beforeStorage` dry lot `nextDaySpoilagePct: 0`, wet lot `0.1` |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/bin-entry.ts#recordBinEntry` (single 10% value budget; 2% quantity removed inside it) | `bun test …` F-08 (`500,000 → 450,000`, `1,000 → 980`, `smoke_damaged`); `probe-entry-gating` `staffedEnterHighRisk` `valueCents: 450,000` |
| F-09 | Info | Implemented and verified | `lat.md/environmental-systems.md#Worker safety` (documented entry hazard + Night dust-load explosion as the only dust/fire loss, `probe_bin`, dust observability, shared gate) | source-verified; matches `applyStorageExplosion` consumers |

Extra stage-1 gap closed during implementation: `get_storage_status` now publishes
`binDustFireRiskIndex` per lot (`src/farmbench/tools/registry/observability.ts`).
