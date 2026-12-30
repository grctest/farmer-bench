# Findings and fixes (severity-ranked)

Evidence classes:
- `source-verified` — read from current `src/` and `lat.md` on 2026-12-29.
- `dispatcher-probed` — fixed-seed `--seed 1` run through
  `createSession` / `invokeTool`; script + output in `probes/`.
- `engine-probed` — direct `soil-test.ts` calls with seed 1 state.

| Rank | Finding | Severity | Evidence |
|---|---|---|---|
| F-01 | Pending precision-grid zones/rates leak before availability | High | probe-04 + source |
| F-02 | `get_soil_report` rejects `fieldId`/`field_id` | Medium | probe-01 + manifest |
| F-03 | Bare-ground soil tests never decay; MRTN vs fertilizer WO disagree | Medium | probe-03 + source |
| F-04 | Nitrate credit is advisory-only; never changes booked `fertilise_field` N rate | Medium (design gap) | probe-03 + source |
| F-05 | Waterlogging sampling-condition branch is unreachable from state | Medium/Low | probe-02 + source |
| F-06 | Settlement stamps `creditedKgHa` with no applied kg/ha disclosure | Low/Medium | probe-03 + source |
| F-07 | Heavy-rain invalidation unreachable at seed 1 | Low | probe-02 + year scan |
| F-08 | `scout_field_visit` does not vary sampling conditions | Low | probe-04 + source |
| F-09 | Dead immediate-credit branch in `soil_test`; `fertilise_field` camelCase rate alias rejected | Low | source + probe |

---

## F-01 — Pending precision-grid zones/rates leak before availability (High)

**What happens.** A precision-grid `soil_test` returns
`prescriptionsPending: true` and the `soil_test` response withholds zones.
`get_field_status` and `get_zone_detail` also withhold them. But
`get_management_zones` immediately returns three zones and P/K prescription
rates on the sampling day (`probes/probe-04-pending-and-scout.seed1.out`,
`pendingLeak.getManagementZones`). The negotiated latency guarantee is
bypassed for the derived variable-rate data.

**Live-caller chain.** `get_management_zones` handler
(`src/farmbench/tools/registry/advanced-systems.ts:2878`, calls
`describeManagementZoneSeam` at `:2941`) →
`describeManagementZoneSeam` (`src/farmbench/engine/crop-zones.ts:1762`) reads
`field.managementZones` and `field.prescriptions` directly with no
`soilTestResultAvailable` check. Those are written at sampling time by
`fieldWorkToolEntries`' `soil_test` handler
(`src/farmbench/tools/registry/field-work.ts:1354-1364`).

**Fix.** In the `get_management_zones` handler, before calling
`describeManagementZoneSeam`, detect a pending grid test:
```ts
const pendingGrid = field.soilTests?.some(
  (t) => t.samplingMode === 'precision_grid' && !soilTestResultAvailable(t, state.clock),
);
```
and either skip that field's zones/prescriptions or replace them with
`{ prescriptionsPending: true }`, matching `getZoneDetail`'s pending gate
(`src/farmbench/tools/registry/observability.ts:1335-1375`). Add a regression
test: order `precision_grid`, call `get_management_zones`, assert no
`ratePerAcre`; advance to `availableAt`, assert rates appear.

---

## F-02 — `get_soil_report` rejects its documented `fieldId` argument (Medium)

**What happens.** `get_soil_report` with `{ fieldId: 'F-001' }` returns
`VALIDATION_ERROR` (`must NOT have additional properties`), while
`get_soil_status` accepts the same argument and `get_soil_report`'s handler
reads it. The committed manifest confirms the schema omits the key
(`docs/reference/tools/observe-5.json` has only `cursor, days, from_day, limit,
mode, to_day, year_index, zone_id`; `observe.json` for the alias has
`field_id`).

**Live-caller chain.** Dispatcher validation → `fallbackInputSchema` →
`readToolArgKeys` (`src/farmbench/tools/registry.ts:350-390`) keeps id keys
only when their words appear in the description; `get_soil_report`'s
description (`src/farmbench/tools/registry/observe.ts:976-982`) does not
mention a field. Handler reads `input['fieldId'] ?? input['field_id']`
(`observe.ts:994-996`).

**Fix.** Declare the schema explicitly (observe.ts near `:983`):
```ts
inputSchema: schemaWithExtraArgs('get_soil_report', 'observe', {
  fieldId: { type: 'string' },
  field_id: { type: 'string' },
}),
```
or add `fieldId` to the description so the fallback keeps it. Add an explicit
schema for `get_soil_status` in `observability.ts:2448` too, so the alias cannot
drift from its documented surface. Regression test: call both reads with
`fieldId` and expect `OK`.

---

## F-03 — Bare-ground tests never decay; the two decision consumers disagree (Medium)

**What happens.**
- `get_corn_mrtn_n_rate_band` computes the credit with
  `soilTestNitrateCredit(test, clock, field.cropStand !== undefined)`
  (`src/farmbench/tools/registry/observe.ts:842`). On bare ground this is
  `activeGrowingConditions = false`, so `freshnessFactor = 1` forever,
  regardless of `ageDays`.
- `createFertilizerWorkOrder` calls
  `soilTestNitrateCredit(test, clock, false)` and *then* applies
  `nitrateCreditDecay(measuredLb, ageDays, halfLifeDays)` unconditionally
  (`src/farmbench/tools/registry-work-orders.ts:1666-1680`).
- The same test therefore produces a full credit in the MRTN readout and a
  decayed credit in the fertilizer work-order warning.
- In addition, `validityWindowDays` reports 730–1,460 days as "provisional
  guidance; age is reported without expiry enforcement" — a 2-year-old test
  stays usable and undecayed in the MRTN band.

**Probe.** `probes/probe-03-credit-decision.seed1.out` shows the band credit
at day 3 (`ageDays: 2`, `freshnessFactor: 1`) and the source chain above shows
the divergence on any older record.

**Fix.** Introduce one shared decision helper in `soil-test.ts`, e.g.
`soilTestNitrateCreditForDecision(record, clock)` that always applies the
30-day half-life by `soilTestAgeDays`, and have both `observe.ts:842` and
`registry-work-orders.ts:1666` call it (delete the duplicate decay in
`registry-work-orders.ts`). Publish a `stale` boolean when
`ageDays > validityWindowDays.maximum` (or after
`SOIL_TEST_NITRATE_HALF_LIFE_DAYS` multiples), and add a `staleAfterDays` field
to `get_soil_report`.

---

## F-04 — Credit is advisory-only for the booked nitrogen rate (Medium, design gap)

**What happens.** The prompt asks: does the credit change a real
`fertilise_field` nitrogen rate? No. The credit changes:
- the advisory `get_corn_mrtn_n_rate_band` output
  (`observe.ts:831-940`), and
- a `corn_underfed:rate_<x>_below_credited_rate_<y>` warning for a planted corn
  crop with a known previous crop (`registry-work-orders.ts:1694-1714`).

`rateValue` in `createFertilizerWorkOrder` is always the caller-supplied
`rate_lb_ac` or a planned prescription; the credit never changes it and is not
included in the `fertilise_field` response (`registry-work-orders.ts:1830-1970`).
Most pre-plant decisions never trigger the warning. This matches the `lat.md`
contract ("decision use remains advisory ... the agent remains responsible for
general rate selection") but leaves the credit without a binding decision
effect.

**Fix (if binding behavior is wanted).** In `createFertilizerWorkOrder`:
- when `productId === 'fertilizer-n'` and no rate is supplied, default to the
  credited recommendation;
- always echo `creditedRateLbNPerAcre` and `nitrateCreditLbNPerAcre` on the
  response for `fertilizer-n`;
- emit the under-application warning for pre-plant orders too (use field
  history for the previous crop);
- optionally return `RATE_BELOW_CREDITED` when the requested rate is below
  the credited minimum for corn-after-corn/soybean/alfalfa.
If advisory-only is intentional, at minimum embed the band/credit in the
`fertilise_field` result so the agent sees the credit before booking.

---

## F-05 — Waterlogging condition is unreachable from state (Medium/Low)

**What happens.** `soilTestSamplingConditions`
(`src/farmbench/tools/registry/field-work-advisory.ts:297-368`) sets
`waterContentFraction = soil.waterMm / 1000` and
`saturationFraction = soil.saturation`. The soil invariant caps
`soil.waterMm <= fieldCapacityMm` (`src/farmbench/engine/soil.ts:257-258`).
For seed 1 loam: `fieldCapacityMm = 200`, `saturation = 0.4` → max WFPS
`0.5`, below the `0.9` threshold in `assessSoilTestSamplingConditions`
(`src/farmbench/engine/soil-test.ts:286`). The `waterlogging` branch can only
be hit by direct engine callers passing synthetic `waterFilledPoreSpace`
(`probe-02...out` shows the engines branch works with 0.95 but reports
`waterloggingReachableAtSeed1: false`).

**Fix.** Make WFPS normalization physically consistent and reachable, e.g.
compute `waterFilledPoreSpace = soil.waterMm / (soil.saturation * 1000)` (same
cap) → instead compare against a realistic saturation state: allow waterMm to
exceed field capacity temporarily when rain/irrigation saturates the soil, or
lower the threshold to a value reachable at field capacity, or provide a paid
sampling-condition input path. Whichever is chosen, add a live-path test that
reaches the branch through `soil_test`.

---

## F-06 — Settlement does not disclose actually applied kg/ha (Low/Medium)

**What happens.** `settleSoilTestNitrateCredits` (`soil-test.ts:533-575`) tops
the soil nitrate pool up to `measuredKgHa` and stamps
`nitrateCreditSettlement = { creditedKgHa, settledAt }`. At seed 1 the pool is
55 kg/ha and the measurement is 47.5875 kg/ha, so `appliedKgHa = 0` and
`soil.nitrateNitrogenKgHa` stays 55, yet `creditedKgHa` is reported as 47.5875
(`probe-03...out`). The agent cannot tell whether state changed.

**Fix.** Add `appliedKgHa` (computed as the existing local `appliedKgHa`),
`poolBeforeKgHa` and `poolAfterKgHa` to `nitrateCreditSettlement`, and surface
them in `get_soil_report` (`observe.ts:1017-1130`). No digit change needed;
this matches the existing unit test intent.

---

## F-07 — Heavy-rain invalidation unreachable at seed 1 (Low)

**What happens.** `assessSoilTestSamplingConditions` requires
`precipitationPastSevenDaysMm > 50` with `precipitationHistoryDays === 7`.
At seed 1 the max 7-day precipitation in year 1 is 23.8 mm
(`probe-02...out` + year scan), so the branch cannot fire at the prompt's
fixed seed. Other seeds do reach it (seed 2: 116.9 mm, seed 5: 103.5 mm, seed
42: 178.2 mm).

**Fix.** Document the seed-1 coverage gap, or lower the threshold to a value
reachable under seed 1 (e.g. 25 mm), or add a seed-1 weather fixture that
produces a >50 mm week.

---

## F-08 — `scout_field_visit` does not vary sampling conditions (Low)

**What happens.** The prompt's persona says to vary sampling conditions with
`scout_field_visit`. `soilTestSamplingConditions` reads only completed
`fertilize` work orders, manure application records, `soil.waterMm` and weather;
scouting history is never read. A day-1 `scout_field_visit` leaves the stored
conditions and `soil.waterMm` identical (`probe-04...out`).

**Fix.** No code change if the state-derived contract is intended; document
that only fertilizer/manure timing and weather alter conditions, and optionally
expose a read-only `get_soil_sampling_conditions` preview so an agent can time
sampling without guessing.

---

## F-09 — Minor wiring issues (Low)

- **Dead immediate-credit branch** in the `soil_test` handler
  (`src/farmbench/tools/registry/field-work.ts:1307-1360`):
  `resultsAvailable` is always false immediately after
  `createSoilTestRecord`, so the sampling-time `soilTestNitrateCredit` /
  `applyNutrientFlux` branch is unreachable. Remove it or gate it explicitly.
- **`fertilise_field` camelCase rate alias rejected** (`probe`: passing
  `rateLbPerAcre` gave `VALIDATION_ERROR` requiring `rate_lb_ac`). The handler
  reads `rateLbPerAcre`/`rate_lb_ac`/`rateLbPerAc`, but the schema only exposes
  `rate_lb_ac`. Add `rateLbPerAcre` to the `fertilise_field` input schema
  (`src/farmbench/tools/registry/field-work.ts:596-620`).

---

## Verified-working contracts (no finding)

- `SOIL_TEST_COST_CENTS_PER_COMPOSITE` = 1,500 and
  `soilTestCompositeCount` = 2 for 40 acres / 16 for precision grid; cash and
  `professional_fees` ledger posting match (`probe-01`).
- `soilTestTurnaroundDays` 25/60/15 split and `addSoilTestBusinessDays`
  weekend skip; `availableAt` persisted and validated by
  `assertSoilTestRecord` (`probe-01`).
- `soilTestResultAvailable` gates the report, the alias, the MRTN band, the
  fertilizer work order, ecosystem evidence and all pending-zone reads except
  F-01 (`probe-01`, `probe-03`, source chains).
- Sampling-condition uncertainty visibly changes the reading and nulls the
  nitrate credit (`probe-02`).
- IDW raster is withheld while pending and matches the engine after
  availability (`probe-02`).
- Night settlement is once-per-record and idempotent (`probe-03`).
