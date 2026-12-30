# Stage 3 — Availability gate

## Contract from the docs

- `soilTestResultAvailable` withholds the result until
  `availableAt`; `get_soil_report` (and its alias `get_soil_status`) must show a
  pending status and publish composites, nitrate credit and the IDW raster only
  once the result is available.
- `get_field_status`/`get_zone_detail` must withhold pending precision-grid
  zone reads; the `soil_test` response returns `prescriptionsPending` instead of
  publishing prescriptions.

## Code path verified (live-caller chain)

- `soilTestResultAvailable` (`src/farmbench/engine/soil-test.ts:446`) uses
  absolute run-day comparison.
- `get_soil_report` (`src/farmbench/tools/registry/observe.ts:976`) calls it
  per test at `:1018`, gates `composites`, `nitrateCredit`, `idwSurface` and
  `interpolateSoilTestIdw` (`:1039`) behind it.
- `get_soil_status` (`src/farmbench/tools/registry/observability.ts:2448`) is a
  true alias delegating to the `get_soil_report` tool.
- `get_corn_mrtn_n_rate_band` filters available tests at `observe.ts:831`;
  `createFertilizerWorkOrder` filters at
  `src/farmbench/tools/registry-work-orders.ts:1657`; `filedSoilTestForYear`
  (`soil-test.ts:457`) gates ecosystem evidence through
  `ecosystemSoilTestEvidence` (`src/farmbench/engine/ecosystem-markets.ts:486`);
  `get_observation`/`get_field_status` strip `soilTests`
  (`observe.ts:446`).

## What works (seed 1 runtime evidence)

`probes/probe-01-sampling-turnaround.seed1.out` and
`probes/probe-03-credit-decision.seed1.out`:

| Day / clock | `status` | composites | nitrateCredit | IDW | settlement |
|---|---|---|---|---|---|
| day 1 morning (sampling) | pending | absent | absent | absent | absent |
| day 2 morning | pending | absent | absent | absent | absent |
| day 3 morning (`availableAt`) | complete | present | present | only for grid | `settledAt` day 3, once |
| day 4 morning | complete | present | present | — | unchanged (idempotent) |

- The report flips exactly on the morning of `availableAt`, not before.
- Before availability `get_soil_report` returns
  `tests[0].status: 'pending'`, no `composites`, no `nitrateCredit`.
- `get_soil_status` with `{ fieldId: 'F-001' }` returns `OK` and the same
  payload.
- `get_field_status` returns `prescriptionsPending: true` and
  `prescriptionCount: 0` while the grid test is pending; `get_zone_detail`
  returns `prescriptionsPending: true` with zero prescriptions; the
  `get_observation` fields carry no `managementZones`.
- A precision-grid pending report has no `idwSurface`; after availability the
  report carries a 25-point 5×5 raster matching `interpolateSoilTestIdw`
  exactly (`matchesDirectEngine: true`).

## What is broken or missing

### A. `get_soil_report` rejects the documented `fieldId` argument (Medium)

`probes/probe-01...out`:
```
getSoilReportFieldIdArg: { code: 'VALIDATION_ERROR',
  issues: [{ path: '', message: 'must NOT have additional properties' }] }
```

The handler reads `fieldId` / `field_id` and the alias `get_soil_status`
advertises and accepts it, but `get_soil_report` declares no `inputSchema`. The
fallback read schema (`fallbackInputSchema` →
`readToolArgKeys` in `src/farmbench/tools/registry.ts:350-390`) only retains an
`*Id` argument when its words appear in the description; the
`get_soil_report` description does not mention `field`. So the canonical tool
cannot be scoped to a field even though its implementation supports it, and the
call fails before reaching the handler.

**Fix:** add an explicit schema in `observe.ts` near line 976:
`inputSchema: schemaWithExtraArgs('get_soil_report', 'observe', { fieldId: { type: 'string' }, field_id: { type: 'string' } })`,
or add `fieldId` to the description so `readToolArgKeys` keeps it. Also add an
explicit schema to `get_soil_status` so the alias cannot drift from its
description.

### B. `get_management_zones` leaks pending precision-grid zones/rates (High)

`probes/probe-04-pending-and-scout.seed1.out` on the sampling day, while
`soil_test` reports `prescriptionsPending: true` and the report is `pending`:

```
getManagementZones: {
  code: 'OK',
  zoneCount: 3,
  firstPrescription: { id: 'RX-P-Z-01', productId: 'fertilizer-p2o5',
                       ratePerAcre: 4.461, status: 'planned' }
}
```

`get_management_zones` calls `describeManagementZoneSeam`
(`src/farmbench/engine/crop-zones.ts:1762`) which has no pending-test filter;
the zones and P/K prescriptions were written to the field at sampling time.
This bypasses the entire turnaround delay for the derived variable-rate rates.
It contradicts the documented behavior that pending zone reads are withheld
(and that `get_zone_detail`/`get_field_status` already do so via the
`pendingTests` checks at `observability.ts:550` and `:1335`).

**Fix:** in the `get_management_zones` handler
(`src/farmbench/tools/registry/advanced-systems.ts:2878`), compute
`pendingGrid = field.soilTests?.some(t => t.samplingMode === 'precision_grid' && !soilTestResultAvailable(t, state.clock))`
and either suppress `managementZones`/`prescriptions` for that field or return
`prescriptionsPending: true`, mirroring `getZoneDetail`. Add a regression test
that orders a precision-grid test and asserts no zone rates are returned until
`availableAt`.

## Other gate checks that pass

- `soilTestResultAvailable` is the single gate used by every credit consumer
  traced (report, alias, MRTN band, fertilizer work order, observation views,
  lime work order, ecosystem evidence).
- `assertSoilTestRecord` rejects a `nitrateCreditSettlement.settledAt` earlier
  than `availableAt` (`soil-test.ts:624-634`).
