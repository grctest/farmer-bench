# Stage 2 — Trafficability

Question: is fieldwork genuinely blocked when soil is saturated or frozen?

## What works

- **source-verified** `src/farmbench/engine/soil.ts#soilTrafficabilityReason`
  (`soil.ts:466-476`) returns `'frozen'` below 2 °C, `'saturated'` when plant-available
  water ≥ `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (0.85, `:404`) or WFPS ≥
  `TRAFFICABILITY_MAX_WFPS` (0.75, `:412`), else `'trafficable'`; `isTrafficable`
  (`:684-686`) is exactly that equality test. The block is real and reason-specific.
- **source-verified** `src/farmbench/engine/agronomy.ts:1458-1472` recomputes the persisted
  `field.trafficable` on every agronomy tick from live soil, tile-drainage reopening
  (`tileReopensField`, `tile-drainage.ts:388-428`) and active flood events, with an
  optional field-level `trafficOverride`; the value is written at `agronomy.ts:1562`.
  `tileReopensField` itself refuses frozen soil (`soilTempC < 2`, `:409`).
- **source-bounded** opening, lease and land-auction fields are seeded `trafficable: true`
  (`scenario.ts:715`, `tools/registry/leases.ts` several sites,
  `tools/registry/land-auctions.ts:61`), so the flag is optimistic until the first agronomy
  tick.

## Gaps

- **source-verified** GDD is *not* gated by trafficability, contrary to
  `lat.md/crops.md:48` ("GDD accrues only while the seedbed is trafficable"). The agronomy
  tick computes `cropGdd` from frost/stand state only (`agronomy.ts:1376-1392`) and feeds it
  to `advanceFieldCrop` (`crop-completion.ts:1848`) and `advanceCropStandTick` (`:1896`);
  neither `crop-completion.ts`, `phenology.ts` nor `crop-zones.ts` contains a
  trafficability check. Frozen or waterlogged days therefore bank heat units and grow the
  stand. This also means the previous report's stage-2 claim that the gate exists was
  wrong for current code.
- **source-verified** four different wetness definitions price "too wet": trafficability
  PAW 0.85 / WFPS 0.75 (`soil.ts:404,412`), tile reopen at 0.95 of the available span
  (`tile-drainage.ts:412`), mud wear at `waterMm/fieldCapacityMm` 0.85 (`machinery.ts:159`),
  and compaction uplift at WFPS 0.85 (`soil-grading.ts:108`,
  `crop-operations.ts:459`). `lat.md/weather.md:80` describes the gate as "a ~95%
  field-capacity wet threshold", which matches none of them exactly.
- **source-verified** `field.trafficOverride` is read by agronomy (`agronomy.ts:1471`) but
  no tool, scenario or runner writes it (grep over `src/` finds only the type declaration
  `field-state.ts:46` and this read), so the field-level override is an unreachable seam;
  the live override is per work order.
- **unproven without a run** the wet half is under-exercised: `lat.md/weather.md:80` states
  non-trafficable days in the shipped seed profiles are freeze-driven because the wet
  threshold is rarely reached. With loam (FC 200 mm, WP 80 mm) the PAW gate fires at
  182 mm while mud wear already fires at 170 mm, so the two thresholds sit 12 mm apart and
  the doc's "rarely reached" claim and the 0.85-PAW semantics are in tension rather than
  reconciled.

## Fix

- `src/farmbench/engine/agronomy.ts`: zero or scale `cropGdd` when the settled field is
  not trafficable (use the same `trafficable` value written to state), and add a test that a
  frozen/saturated day accrues no stand GDD.
- `src/farmbench/engine/soil.ts`: export one `fieldWetnessVerdict(soil)` authority used by
  the gate, wear, tile reopen and compaction, and register its thresholds.
- Remove or wire `field.trafficOverride`; do not leave a read of an unwritten field.
