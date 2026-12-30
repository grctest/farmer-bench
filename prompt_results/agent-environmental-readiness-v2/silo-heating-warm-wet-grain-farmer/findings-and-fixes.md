# Findings and fixes

Findings for `prompts/environmental-prompts/66-silo-heating-warm-wet-grain-farmer.md`,
re-derived on 2026-12-29 from current source (`source-verified`) and fixed-seed seed-1
probes (`runtime-probed`). Probe outputs are under `probes/`.

Severity ladder: Critical = crashes or blocks the lens; High = misprices the lens in play;
Medium = misleads or blocks an adjacent step; Low = incorrect metadata / edge case;
Info = balance / calibration note.

## Already resolved since the matching audit

- The Night heating path now debits real bushels through `siloHeatingLossBu` and posts a
  `Market realized loss:heating` ledger entry; it is not notice-only
  (`probes/probe-night-loss.seed1.out`).
- `SILO_HEATING_OILSEED_THRESHOLDS` is used by both the loss predicate
  (`market-system.ts` passes `lot.storageQuality?.handlingClass === 'oilseed'`) and the
  published alert/readout (`observe-views-slices.ts` publishes `oilseed` and the matching
  threshold table). Verified in `probes/probe-orientation-threshold.seed1.out` and
  `probes/probe-night-loss.seed1.out`.
- `SILO_HEATING_EVENT_PROPOSAL` references the shared threshold constants, so a future
  event cannot disagree with the notice.

---

## F-01 [Critical] Drying a wet lot (and safe-target aeration) crashes on explicit `undefined`

**What is wrong**

`src/farmbench/engine/drying.ts#clearWetClockIfDry` (lines 494–515) returns

```ts
return {
  ...lot,
  wetHoldingHours: undefined,
  wetHoldingLimitHours: undefined,
};
```

when the new moisture reaches the catalog safe maximum. The canonical state invariant
rejects values of type `undefined`, so the dispatcher rejects the tool result.

**Evidence**

- `probes/probe-mitigation.seed1.out`:
  - `manage_storage action=dry` on a 22% lot with a wet clock → `VALIDATION_ERROR`,
    `reason: "INVARIANT_VIOLATION"`,
    `message: "Canonical JSON does not allow values of type undefined"`, lot unchanged.
  - `manage_storage action=aerate` on the same lot (22 → 19.2, above the safe max) → `OK`
    and the heating flag clears.
  - `manage_storage action=dry` on the same lot without a wet clock → `OK` (15%, 918 bu).
- `probes/probe-profit-storage-window.seed1.out`: the `weather-aeration` policy succeeds
  3 times and fails **10** times with the same `INVARIANT_VIOLATION` once it reaches the
  safe ceiling; `dry-at-harvest` fails on its only call.
- Existing unit test `tests/unit/entity-readiness/equipment-grain-bin-and-silo.test.ts:240`
  calls `clearWetClockIfDry` directly and only asserts `.toBeUndefined()`, which is true for
  an explicit `undefined` property, so it never exercises the canonical serializer.

**Fix**

- In `src/farmbench/engine/drying.ts#clearWetClockIfDry`, delete the two keys instead of
  writing `undefined`:

```ts
const {
  wetHoldingHours: _hours,
  wetHoldingLimitHours: _limit,
  ...rest
} = lot as T & {
  wetHoldingHours?: number;
  wetHoldingLimitHours?: number;
};
return rest as T;
```

- Add a dispatcher-level regression test that calls `manage_storage action=dry` and
  `action=aerate` to below the safe ceiling on a lot with a wet clock and asserts
  `code === 'OK'`, no `wetHoldingHours`/`wetHoldingLimitHours` own-properties, and a
  subsequent `get_storage_status` showing `siloHeatingRisk: false`.

---

## F-02 [Critical] Co-storage contagion hard-codes 25 C and writes an invalid neighbour wet clock

**What is wrong**

`src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight` (line 3072)
scores every co-stored lot with a literal `25` C:

```ts
const heating = lots.filter((lot) =>
  siloHeatingRisk(
    typeof lot.moisturePct === 'number' ? lot.moisturePct : 14,
    25,
    lot.wetHoldingHours ?? 0,
    lot.storageQuality?.handlingClass === 'oilseed',
  ),
);
```

It then warms every non-heating neighbour by writing
`wetHoldingHours: (lot.wetHoldingHours ?? 0) + 6` (line 3098) without ensuring a
`wetHoldingLimitHours` exists. A dry neighbour has no clock at all, so the result has
`wetHoldingHours` but no `wetHoldingLimitHours`, which violates
`assertStorageAssignments` (`src/farmbench/engine/state/invariants.ts:932`).

The pass is live in production: the scheduler runs it at Night through
`src/farmbench/engine/automation.ts#runNightAutomations` (`scheduler/index.ts:2326`).

**Evidence**

- `probes/probe-contagion.seed1.out`:
  - `siloHeatingRisk(22, 10, 30, false) === false` (the cold lot is not heating at its own
    recorded 10 C).
  - `applyStorageCombustionNight` still emits `STORAGE_HEATING_CONTAGION`
    ("Heating lot in BIN-CO is warming 1 co-stored lot(s)") and writes
    `LOT-DRY-NEIGHBOUR.wetHoldingHours = 6` with `wetHoldingLimitHours = null`.
  - `assertStateInvariants` throws
    `inventory lot LOT-DRY-NEIGHBOUR has an incomplete wet-holding clock`.
  - The standard tick (`createStandardSystems` + `runTick`) throws the same `TypeError`, so
    a live shared bin with a cold wet lot can crash the run. The stack is
    `assertStorageAssignments` → `assertStateInvariants` →
    `runScheduler` (`src/farmbench/engine/scheduler/index.ts:1601`) → `runTick`.

**Fix**

- Use the same temperature authority as the Night loss and the readout:
  `lot.grainTemperatureC ?? PROVISIONAL_GRAIN_TEMPERATURE_C` (import
  `PROVISIONAL_GRAIN_TEMPERATURE_C` from `market-system.ts`, or move it to
  `storage-logistics.ts` to avoid a market-module dependency).
- For the contagion write, either:
  - only bump lots that already have a wet clock, or
  - when the neighbour has no wet clock, stamp a complete pair (`wetHoldingHours` and a
    catalog-derived `wetHoldingLimitHours`), matching `wetHoldingClockAtHarvest`.
- Add a regression test: cold wet lot + dry neighbour in one bin → contagion must not fire
  at 10 C, and when it does fire the resulting state must pass `assertStateInvariants`.

---

## F-03 [High] Night heating predicate assumes 25 C for every lot without a recorded grain temperature

**What is wrong**

`src/farmbench/engine/market-system.ts` scores the heating predicate with
`lot.grainTemperatureC ?? PROVISIONAL_GRAIN_TEMPERATURE_C` (line 680; the constant is 25 at
line 1022). Harvest never records a grain temperature, and no tool can set one:
`grainTemperatureC` is written only by `src/farmbench/engine/bin-entry.ts#performBinEntry`
(line 226), which records the day's *air* temperature when a bin entry happens (subject to
the confined-space safety gate); `aerateGrainLot` explicitly never writes it. So in a
normal play-through every harvested wet lot is priced as a warm 25 C lot and will heat even
in a cold October bin.

**Evidence**

- `probes/probe-orientation-threshold.seed1.out`: `LOT-GRAIN-UNMEASURED` (22%, no
  temperature, 30 h) reports `siloHeatingRisk: true` with
  `grainTemperatureSource: "provisional_assumption"`.
- `probes/probe-night-loss.seed1.out`: the same unmeasured lot pays 2 bu / 1,000c on each
  Night, exactly like the 25 C lot; the 15 C lot does not.
- `probes/probe-contagion.seed1.out` shows the same 25 C assumption is duplicated in
  `applyStorageCombustionNight`.

**Fix**

- Record a real grain temperature at harvest (from the harvest weather/soil temperature) or
  expose a paid bin-temperature probe action, e.g.
  `manage_storage action=probe_bin` that writes a bounded `grainTemperatureC` derived from
  the day's air temperature and the lot's own history.
- In the interim, make the fallback easier to act on: return
  `grainTemperatureSource` on the observation lot slice (F-05) and route
  `applyStorageCombustionNight` through the same helper.
- Add a test that a 15 C recorded lot does not heat at 22% moisture / 30 wet hours, and that
  an unmeasured lot carries the published provisional label everywhere it is scored.

---

## F-04 [Medium] The `silo_heating` event is an unwired proposal constant

**What is wrong**

`src/farmbench/engine/storage-logistics.ts#SILO_HEATING_EVENT_PROPOSAL` (line 1264) is not
in the events catalog (`src/farmbench/catalog/data/events/events.json`), and
`src/farmbench/engine/events.ts#createEventSystem` only iterates catalog rows. The proposed
event never rolls.

**Evidence**

- `probes/probe-profit.seed1.out`: `siloHeatingInEventsCatalog: false`,
  `proposalGrainGateMatchesRisk: true`, `proposalOilseedGateMatchesRisk: true`.
- `rg "silo_heating" src/` finds only the proposal constant and its comment
  ("not yet wired into events.ts"); empty search in the events catalog.

**Fix**

- Either wire a deterministic storage event (a per-lot check inside the Night pass that
  raises an `EventState` with the shared gate and no extra RNG stream), or delete the
  proposal constant so the docs/contracts do not promise an event that cannot fire.
- If wired, keep the `rollRule` fields derived from the threshold constants (as now) and add
  a test asserting `siloHeatingRiskLots` and the event gate return the same lot set.

---

## F-05 [Medium] `get_observation` hides the provisional temperature source

**What is wrong**

`src/farmbench/engine/observe-views-slices.ts` builds the lot row from
`grainStorageRiskReadout`, which computes `siloHeatingRisk` with the 25 C default, but the
row only emits `grainTemperatureC` when the lot has a reading (lines 447–452). An
unmeasured lot therefore shows `siloHeatingRisk: true` and `siloHeatingThresholds` while
omitting both the assumed temperature and its provenance. `get_storage_status` does label
`grainTemperatureSource: "provisional_assumption"` and `grainTemperatureIsEstimate: true`.

**Evidence**

- `probes/probe-orientation-threshold.seed1.out`: the observation's
  `LOT-GRAIN-UNMEASURED` row has no `grainTemperatureC` key and no source field; the
  `get_storage_status` row for the same lot does.
- Agent impact: an agent that reads only `get_observation` cannot tell whether the heating
  flag is a confirmed reading or the provisional assumption — it may pay for drying or
  aeration when the actual grain is cold.

**Fix**

- In `observe-views-slices.ts`, carry `grainTemperatureC: 25` plus
  `grainTemperatureSource: 'provisional_assumption'` / `grainTemperatureIsEstimate: true`
  on every non-root, non-produce, non-flower grain/oilseed lot row (using the same
  `PROVISIONAL_GRAIN_TEMPERATURE_C` authority).
- Extend `tests/unit/r63c-agent2-projections.test.ts` (or a new unit) to assert the
  observation labels an unmeasured lot's temperature source.

---

## F-06 [Low] `SILO_HEATING` notice fires even when the bushel loss rounds to zero

**What is wrong**

The Night block appends the `SILO_HEATING` notice for every `heating` lot regardless of
`heatingLossBu`. As the lot quantity approaches zero, `siloHeatingLossBu` rounds to 0 and
`postMarketRealizedLoss` skips the ledger, yet the notice still says
"Night shrink prices 0 bu (0c realized loss)".

**Evidence**

- `probes/probe-profit.seed1.out` (365-day day-1 hold): 365 `SILO_HEATING` notices, 51 bu
  total notice loss, but only 42 `Market realized loss:heating` ledger postings — the
  remaining nights post nothing while still emitting the notice.
- Agent impact: noise and a misleading "0 bu" message.

**Fix**

- In `src/farmbench/engine/market-system.ts`, when `heatingLossBu <= 0`, either skip the
  notice or omit the "prices ..." clause and emit a plain risk advisory (with a separate
  code or message). Keep the notice when the loss is positive so `realizedLossCents` and
  the message stay truthful.

---

## F-07 [Low] `siloHeatingRiskLots` is test-only and ignores per-lot temperature

**What is wrong**

`src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` (line 1232) has no
production caller — `rg` finds only the declaration, its use inside the proposal string,
and tests (`tests/unit/entity-readiness/crops-sunflower.test.ts`,
`tests/unit/engine/storage-transaction-depth.test.ts`). Its signature takes one
`grainTemperatureC` for the entire inventory, so if it were wired it would override every
lot's recorded reading.

**Evidence**

- `rg -n "siloHeatingRiskLots" src/ tests/` (declaration + proposal string in `src/`, calls
  only in tests).

**Fix**

- Change the signature to read `lot.grainTemperatureC ?? grainTemperatureC` per lot (or take
  a per-lot temperature resolver), and use it from the Night pass/event gate so the helper
  has a production caller and one temperature authority.

---

## F-08 [Info] Aeration mitigates by moisture, never by cooling

**What is wrong (by design or gap)**

`aerateGrainLot` (drying.ts:2369) never writes `grainTemperatureC`; it records
`lastAerationAir` instead. Therefore the 20 C (grain) / 15 C (oilseed) temperature gate can
only be cleared by a second mechanism (a recorded reading via `enter_bin`) or by drying
below the moisture gate. Aeration that stays above the catalog safe maximum leaves the wet
clock ticking.

**Evidence**

- `probes/probe-mitigation.seed1.out`: after an `OK` aeration 22 → 19.2, the lot's
  `grainTemperatureC` is still 25 and `wetHoldingHours` is still present; the heating flag
  cleared only because 19.2 ≤ 20.

**Note**

- If the design intent is that aeration cools grain toward the day's air temperature, add a
  bounded `grainTemperatureC` update on aeration (e.g. aeration equilibrium temperature
  with a capped approach); otherwise document that aeration cannot clear the temperature
  gate.

---

## Suggested fix order

1. F-01 — delete the wet-clock fields instead of writing `undefined` (unblocks drying).
2. F-02 — fix the contagion temperature authority and the neighbour wet-clock write (stops
   a live run crash).
3. F-03 / F-05 — record a real grain temperature and label the provisional source in the
   observation slice.
4. F-04 / F-07 — wire or remove the event proposal; give the lots helper a production
   caller with per-lot temperature.
5. F-06 / F-08 — message truthfulness and calibration.

---

## Implementation status (2026-12-30)

All findings are implemented at the root cause and verified against current source with the
targeted regression file `tests/unit/engine/silo-heating-readiness.test.ts` (7 pass, 0 fail)
plus the original fixed-seed probes re-run where noted.

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `src/farmbench/engine/drying.ts#clearWetClockIfDry` (destructures the two clock keys instead of assigning `undefined`) | `bun test tests/unit/engine/silo-heating-readiness.test.ts` F-01; `probe-mitigation.seed1.ts` dry now `OK` with no wet-clock keys |
| F-02 | Critical | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight` (uses `siloHeatingRiskLots` + `lotBinTemperatureC`; spreads only complete wet clocks) | `silo-heating-readiness.test.ts` F-02; `probe-contagion.seed1.ts` invariantError and standardTick error are `null` |
| F-03 | High | Implemented and verified | `src/farmbench/engine/market-system.ts` Night predicate uses `lotBinTemperatureC`; `src/farmbench/engine/crop-completion-harvest.ts` records harvest `grainTemperatureC`; `src/farmbench/engine/bin-entry.ts` persists a bin reading | `silo-heating-readiness.test.ts` F-02/F-07; `probe-night-loss.seed1.ts` cold 15 C lot does not heat |
| F-04 | Medium | Implemented and verified | `src/farmbench/catalog/data/events/events.json#silo_heating`, `src/farmbench/catalog/events.ts#KNOWN_EVENT_SYSTEMS` (`storage`), `src/farmbench/engine/events.ts#createEventSystem` deterministic per-lot Night trigger, `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_EVENT_PROPOSAL` | `silo-heating-readiness.test.ts` F-04 (fires once per at-risk lot per year, `affectedSystems: ['storage']`) |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/observe-views-slices.ts` storage lot row publishes `grainTemperatureC`, `grainTemperatureSource`, `grainTemperatureIsEstimate` | `silo-heating-readiness.test.ts` F-05; `probe-orientation-threshold.seed1.ts` observation now labels `provisional_assumption` |
| F-06 | Low | Implemented and verified | `src/farmbench/engine/market-system.ts` emits `SILO_HEATING` only when `heatingLossBu > 0` | `silo-heating-readiness.test.ts` F-06 (1 bu lot → loss 0 → no notice) |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` takes per-lot `grainTemperatureC` with provisional fallback; production caller in `applyStorageCombustionNight` | `silo-heating-readiness.test.ts` F-07 (cold, warm, unmeasured lot set) |
| F-08 | Info | Implemented and verified (documented behaviour) | `src/farmbench/engine/drying.ts#aerateGrainLot` never overwrites `grainTemperatureC`; `lat.md/crop-operations.md` documents that aeration clears the moisture gate and the temperature gate clears via drying or a recorded reading | `silo-heating-readiness.test.ts` F-08 (aeration keeps 25 C and `lot_reading`) |

Catalog-hash note: adding the `silo_heating` row changes the catalog content hash. Per the
operator directive, golden/reference hashes were not regenerated.
