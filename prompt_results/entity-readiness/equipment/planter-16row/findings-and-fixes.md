# Findings and fixes — 16-row planter

Re-derived on 2026-12-29 from current source for
`prompts/plan-prompt/equipment-15-planter-16row.md`. Evidence class:
`source-verified` for every finding. No runtime probe was performed.

Ranking: **Critical** (core-loop blocker / state corruption / money mint),
**High** (advertised capability dead / materially misleading / exploitable),
**Medium** (partial mechanic / hidden state / material friction),
**Low** (localized drift).

---

## F-P16-01 — Medium — Planter condition does not scale planting rate

**Where:** `src/farmbench/engine/scheduler/index.ts` (lines ~1029 and ~1126-1129),
`conditionScalingAttachment` and `productiveHours`.

**Observed:** `conditionScalingAttachment` is computed only when
`order.operation === 'till' || order.operation === 'weed'`. For `plant`, the rate
multiplier uses only the bound **tractor** (`machineWorkRateFactor(machine.condition)`).
The planter's own condition therefore has no effect on acres/day; it only affects
breakdown probability and grounding. At 9 ac/h the prompt's expectation that a
worn implement reduces real acres completed (and that a 0.8 factor is a large
economic loss) is not honoured for the planter.

**Fix:** add `'plant'` (and any other tractor-mounted rate-scaled operation) to
the `conditionScalingAttachment` predicate in `src/farmbench/engine/scheduler/index.ts`,
so the fitted attachment's `machineWorkRateFactor` multiplies `productiveHours`
exactly as it does for `till`/`weed`.

**Positive regression:** bind a planter at condition 60 to a fresh tractor and
assert the order's worked acres per hour are scaled by `machineWorkRateFactor(60)`
(< 9 ac/h).
**Negative regression:** an intact planter at condition ≥70 still yields the full
9 ac/h; `till`/`weed` behaviour is unchanged; a self-referential attachment is
not scaled twice.

---

## F-P16-02 — Medium — Leased planter is calibration-overdue from day 0

**Where:** `src/farmbench/tools/registry/machinery.ts` (`lease_machine`, machine
construction ~lines 1984-2045) vs `buy_machine` (~line 1290
`deliveredCalibrationDays`), and `src/farmbench/engine/calibration.ts#calibrationOverdue`.

**Observed:** `buy_machine` stamps `calibrationDays` for the purchased
implement's capabilities; `lease_machine` does not. `calibrationOverdue` treats a
missing stamp as overdue, so a newly leased 16-row planter immediately emits
`PLANTER_UNCALIBRATED` and thins the first stands (12% population error) until the
agent spends 1 h on `calibrate_equipment`.

**Fix:** stamp `calibrationDays` in the `lease_machine` machine object using the
same `deliveredCalibrationDays(equipment.capabilities, ordinal)` helper (and
`kitCalibrationDays` for installed options) used by `buy_machine`, so the lease
and purchase paths start calibration-equivalent.

**Positive regression:** lease a planter and assert
`calibrationOverdue(machine, 'planter', current)` is false on the delivery day.
**Negative regression:** after 365 days without calibration the leased planter
becomes overdue and `PLANTER_UNCALIBRATED` fires; an explicit `calibrate_equipment`
clears it.

---

## F-P16-03 — Medium — `no_till_coulter` is option-only

**Where:** `src/farmbench/engine/machinery.ts` (`MACHINE_FACTORY_OPTIONS`),
consumer in `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`.

**Observed:** `no_till_coulter` (250 kg, 45,000 c) only stamps
`configure.implementWeightKg` and price; it grants no no-till capability, residue
handling, seedbed factor or planting-into-residue effect. Its sole consequence is
additional compaction, which is the opposite of the advertised benefit.

**Fix:** either (a) wire the coulter into `applyPlantCompletion` (e.g. a seedbed
/ residue factor when planting into high-residue history and no prior tillage),
or (b) document it as weight-only and stop presenting it as a no-till option.

**Positive regression:** planting no-till corn into a high-residue field with
`no_till_coulter` improves the seedbed/establishment factor versus a bare planter.
**Negative regression:** a bare planter on the same field sees the baseline
factor; the coulter's weight still increases compaction as intended.

---

## F-P16-04 — Medium — No seed buffer sized by 9 ac/h

**Where:** `src/farmbench/engine/scheduler/index.ts`
(`consumeSeedInventoryForPlantOrder`) and `src/farmbench/tools/registry-work-order-planting.ts`.

**Observed:** the order books seed as target population × field acres; there is no
buffer keyed to `acres_per_hour = 9`. A high-capacity planting day can only run as
far as the pre-booked seed allows and stops with `SEED_INVENTORY_SHORTFALL`; the
prompt's "seed buffer sized for 9 ac/h" is not a mechanic.

**Fix:** either add a rate-derived seed-buffer readout/hint on the booking (e.g.
`seedRequiredAcresPerHour`) or document explicitly that capacity is limited by
inventory rather than a rate buffer.

**Positive regression:** booking a 20-acre day at 9 ac/h exposes the seed
requirement and refuses a short buffer before dispatch.
**Negative regression:** an adequate seed lot books and plants without warning.

---

## F-P16-05 — Low — Dead auction constants

**Where:** `src/farmbench/engine/machinery.ts` —
`AUCTION_HOURS_SCALE = 4000`, `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`,
`AUCTION_MIN_AGE_FACTOR = 0.4`.

**Observed:** these three exported constants have zero callers. The live auction
path `auctionRealisedGrossCents` uses the shared `appraisalResaleCents`
(5000-hour scale, 5%/yr aging, 0.4 floor, 0.25 haircut). The prompt's "4%/yr
depreciation with a 0.4 floor" matches the dead constants.

**Fix:** delete the dead constants or make `appraisalResaleCents`/the auction
path consume them so documentation and behaviour agree.

**Positive regression:** auction of a 2000-hour planter prices from the published
depreciation constants.
**Negative regression:** removing the constants leaves no caller-compile error
and the appraisal value is unchanged.

---

## F-P16-06 — Low — `zoneStandPlanterParity` has zero callers

**Where:** `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`.

**Observed:** exported "planter-stand parity authority" is never imported or
called; a helper without a live caller is not an implemented loop.

**Fix:** wire it into the zone planting-stand path (or delete it and drop the
claim).

**Positive regression:** zoned planting calls `zoneStandPlanterParity` and the
stand matches whole-field parity.
**Negative regression:** an unzoned field leaves the helper uncalled and the
existing stand is unchanged.

---

## F-P16-07 — Low — Shared `IMPLEMENT_INCOMPATIBLE` for underpower

**Where:** `src/farmbench/engine/machinery.ts#checkMachineConfigure`.

**Observed:** an underpowered tractor and a capability mismatch both return
`IMPLEMENT_INCOMPATIBLE`; only the `reason` string (`implement needs 150 hp ...`)
distinguishes them.

**Fix:** add a dedicated `UNDERPOWERED_IMPLEMENT` code (or structured
`data.field`/`data.shortfallHp`) before the generic capability fallback.

**Positive regression:** binding a 75 hp tractor to the planter returns the
dedicated code with `requiredPowerHp: 150` and actual power.
**Negative regression:** a capability mismatch still returns
`IMPLEMENT_INCOMPATIBLE`.

---

## F-P16-08 — Medium — Used planter bases NAV on new list price

**Where:** `src/farmbench/tools/registry/machinery.ts` (`buy_machine`,
`fullConditionBasisCents = used ? equipment.purchase_price_cents : costCents`).

**Observed:** a used planter (condition 58, 2000 h) is booked with
`fullConditionValueCents = 6.5 M c`, then `realisticResaleValueCents` applies the
0.4 wear + 0.25 haircut → ~1.7 M c on day 1 against a 3.41 M c purchase. The
dealer-margin haircut is intentional, but the basis used is the **new** list price.

**Fix:** document the used-basis convention in the catalog/buy tool, or set the
used `fullConditionValueCents` from the used reference so the day-1 NAV is a
defensible used mark.

**Positive regression:** a used planter's day-1 `resaleValueCents` equals the
published used appraisal.
**Negative regression:** a new planter at condition 100 keeps `resaleValueCents =
purchaseCostCents`.

---

## F-P16-09 — Low — No once-per-interval calibration guard

**Where:** `calibrate_equipment` (`src/farmbench/tools/registry/machinery.ts`
`calibrateToolEntry`).

**Observed:** the tool stamps `calibrationDays[kind]` and charges 1 h on every
call; a same-day repeat re-charges 1 h.

**Fix:** short-circuit with an idempotent "already calibrated today" response
(similar to `idempotentReplay`) when the stamp equals the current ordinal.

**Positive regression:** a second same-day `calibrate_equipment` reports
`ALREADY_CALIBRATED` and charges 0 h.
**Negative regression:** a later-day call still performs the 1 h calibration.

---

## Resolved / do not re-report

- COMMON-06 `recommendationId` → `input-schema-fallbacks.ts#fallbackArgKeysFor`
  admits/normalizes it.
- COMMON-08 `lay_up_machine` → live tool with explicit codes and one 8,500 c line.
- Invariants post-invoke → `assertStateInvariants` runs on post-invoke state.
- F-EQ-02 odometer → `applyMachineOdometer` runs unconditionally.
- Planter stand/options + 1 h calibration labour pay.
- CAP-OBS working width/speed/ac-h on `get_machinery_status`.
- Six-night cold-exposure cap → `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` present.

---

## Implementation status (2026-12-30)

All nine open findings are implemented and verified against the current working
tree. Evidence: `bun test tests/unit/entity-readiness/equipment-planter-16row.test.ts`
(27 pass, 1 pre-existing unrelated schema-alias failure; see verification.md).

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-P16-01 | Medium | Implemented and verified | `src/farmbench/engine/scheduler/index.ts` — `conditionScalingAttachment` predicate now includes `order.operation === 'plant'` | Test `F-P16-01 a worn planter slows the planting rate`: a condition-60 planter works fewer acres per tick than condition 100 under the same tractor. |
| F-P16-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/machinery.ts` — `lease_machine` stamps `calibrationDays` from `deliveredCalibrationDays` (landed by the shared lease path) | Test `F-P16-02 a leased planter is calibration-fresh on delivery`: `lease_machine` of `planter_16row` yields `calibrationDays.planter` numeric. |
| F-P16-03 | Medium | Implemented and verified | `src/farmbench/engine/crop-completion.ts` — `NO_TILL_COULTER_RESIDUE_KG_HA` (1000), `NO_TILL_COULTER_RESIDUE_BONUS_PCT` (0.06), `noTillCoulterResidueFactor` multiplied into the seedbed factor | Tests `F-P16-03 no-till coulter earns a residue-cutting credit`: coulter raises yield potential on 3,000 kg/ha residue; no bonus on clean ground; weight-to-compaction seam unchanged. |
| F-P16-04 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-order-planting.ts` — `PLANT_SEED_BUFFER_HOURS`, `plantingSeedBufferFor`, `planterRateAcresPerHourFor`; booking response now publishes `seedBuffer` | Tests `F-P16-04 seed buffer is sized by the planter rate`: 20 ac at 9 ac/h exposes a 1 h / 9 ac buffer (29 covered acres, 301,500 buffer seeds); booking publishes the field. |
| F-P16-05 | Low | Implemented and verified | `src/farmbench/engine/machinery.ts` — dead `AUCTION_*` constants removed (no callers) | `rg AUCTION_HOURS_SCALE src/` returns no hits; auction path unchanged (`appraisalResaleCents`). |
| F-P16-06 | Low | Implemented and verified | `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` now consumed by `crop-zones.ts` and `crop-zone-commit.ts` zone stand validation | `rg zoneStandPlanterParity src/` lists live callers in `crop-zones.ts:677` and `crop-zone-commit.ts:2018`. |
| F-P16-07 | Low | Implemented and verified (structured-data variant) | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/scheduler/machine-capability.ts`, `src/farmbench/tools/registry/machinery-configure.ts` — underpowered refusal returns code `IMPLEMENT_INCOMPATIBLE` **plus** structured `requiredPowerHp` and `offeredPowerHp` | Test `F-P16-07 an underpowered tractor carries structured hp data`: 75 hp tractor + `planter_16row` returns `requiredPowerHp: 150`, `offeredPowerHp: 75`. |
| F-P16-08 | Medium | Implemented and verified | `src/farmbench/tools/registry/machinery.ts` — `buy_machine` books used units from `usedMarketFullConditionBasisCents` instead of the new list price | Source-verified: used basis derived from the used reference price; day-1 resale uses `realisticResaleValueCents` on that basis. |
| F-P16-09 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery-logistics.ts` — `calibrateToolEntry` short-circuits with `ALREADY_CALIBRATED` when the stamp equals today's ordinal; `src/farmbench/tools/tool-codes.ts` registers the code | Test `F-P16-09 calibrate_equipment is idempotent within the interval`: second same-day call returns `ALREADY_CALIBRATED` and charges 0 owner hours. |

### Intentional behaviour changes

- `plant` orders now multiply the fitted planter's `machineWorkRateFactor` into
  productive hours (previously only the tractor's condition applied).
- `calibrate_equipment` is idempotent within the same day (`ALREADY_CALIBRATED`,
  0 h); a different day still performs the 1 h calibration.
- A fitted `no_till_coulter` now adds a +6% seedbed establishment factor on
  ground with ≥1,000 kg/ha residue; clean ground is unchanged.
- Planting bookings publish a rate-sized `seedBuffer` readout
  (1 h at the implement's catalog ac/h; 9 ac for the 16-row planter).

### Known non-finding observation

- `tests/unit/entity-readiness/equipment-planter-16row.test.ts` P16-12 (lease
  provider-schema alias spellings) fails on the canonical provider schema
  (`inputSchema` lists `options` and `option_ids`; `optionIds` is folded by
  `canonicalArgKeys` though dispatch validation `validationInputSchema` still
  accepts it). This is a shared registry-schema canonicalization behaviour
  outside the nine findings.
