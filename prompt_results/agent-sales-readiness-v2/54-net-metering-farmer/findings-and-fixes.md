# Findings and fixes

Scope: `prompts/sales-prompts/54-net-metering-farmer.md`, re-derived from the
current `src/`/`lat.md/` tree on 2026-12-29 with a fixed-seed (`--seed 1`)
dispatcher probe. Evidence is either a file/symbol + live-caller chain or the
recorded probe output in `probes/probe-net-metering.seed1.out`.

## Severity-ranked findings

### F-01 — High — Standalone generator surplus is quoted but never credited

- **Seam:** `get_power_status` calls `standalonePowerSurplusKwh`
  (`src/farmbench/engine/power-system.ts:670`) and returns
  `standaloneSurplus: { generatedKwh: 1000, meteredKwh: 480,
  enablingTool: 'settle_power_export' }` while the export meter stays `null`
  (`probes/probe-net-metering.seed1.out:standaloneSurplusQuote`).
- **Dead end:** the next tool call `sell_power_export` returns
  `code: NO_POWER_EXPORT`, `exportMeterKwh: 0`
  (`...out:settleStandaloneNoMeter`).
- **Root cause:** the only live caller of `creditPowerExportMeter`
  (`power-system.ts:623`) is `settleEnergyContracts`
  (`src/farmbench/engine/diversified-enterprises.ts:1268`). The
  state-validated helper `creditStandalonePowerSurplus`
  (`power-system.ts:691`) has **no live caller in `src/`** — only
  `src/farmbench/validity/authority-map.ts:63` and unit tests reference it.
  `lat.md/enterprise-economics.md#Final energy settlement guards` says it is
  advisory-only, but the tool readout points the agent at a settlement tool.
- **Impact:** the persona's core loop ("buy a generator, sell surplus back to
  the grid") cannot produce cash or a receivable.
- **Fix (choose one):**
  1. Wire a real metered-standalone path: add a tool (for example
     `meter_standalone_generation`) that calls
     `creditStandalonePowerSurplus(state, generatedKwh)` and then
     `sell_power_export`; update `get_power_status.standaloneSurplus.enablingTool`
     to that tool.
  2. If standalone surplus must stay advisory, change the quote's
     `enablingTool` to `null` and add a note that only energy-site export is
     settleable (`operations.ts:1099-1107`).

### F-02 — Medium — `get_water_status` rejects `plannedMm`, hiding the buy-tariff preview

- **Seam:** `get_water_status` reads `plannedMm`/`plannedAcres` at
  `src/farmbench/tools/registry/water.ts:128-129` and computes
  `projectedEnergyCostCents` at `water.ts:268-279`, but the tool definition at
  `water.ts:118-124` declares no `inputSchema`.
- **Effect:** `toolViewFor` falls back to
  `{ type: 'object', additionalProperties: false }`
  (`src/farmbench/tools/registry.ts:1168-1171`), so the dispatcher rejects the
  arguments.
- **Probe:** `get_water_status {plannedMm: 25}` →
  `code: VALIDATION_ERROR`, `path: ''`,
  `message: 'must NOT have additional properties'`
  (`...out:waterStatusWithPlannedMm`); `get_water_status {}` returns no
  `projectedEnergyCostCents` (`...out:waterStatusNoArgs`).
- **Fix:** add an `inputSchema` to the `get_water_status` entry in
  `src/farmbench/tools/registry/water.ts`:
  ```ts
  inputSchema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      plannedMm: { type: 'number', minimum: 0, maximum: 100 },
      plannedAcres: { type: 'number', minimum: 0 },
    },
  },
  ```
  and mention the inputs in its description.

### F-03 — Medium — Dead `utility` catalog category and stale products README

- **Seam:** `ProductCategorySchema` still admits `Type.Literal('utility')`
  (`src/farmbench/catalog/products.ts:13`), and
  `src/farmbench/catalog/data/products/README.md:15` lists `utility.json`.
- **Reality:** `utility.json` is absent and
  `src/farmbench/catalog/data/products/manifest.json` omits `utility`.
  `get_input_market` returns 73 products with no `utility` category
  (`...out:inputMarket`), and `order_input {productId: 'electricity'}` returns
  `NOT_FOUND` (`...out:electricityOrder`).
- **Fix:** remove the `utility` literal from `ProductCategorySchema` and the
  README row (or add the file + manifest entry if a purchasable electricity
  input is actually intended). Keep `POWER_BUY_CENTS_PER_KWH` as the
  engine-published tariff regardless.

### F-04 — Medium — The 54 readiness evidence lane is a proxy

- **Seam:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1484-1489`
  wraps `powerLens('54-net-metering-farmer', ...)` in `proxyLens(...)`.
  `powerLens` (`:615-651`) only sets `power.availabilityFactor` and a synthetic
  `productId: 'electricity'` lot; it never credits or settles the export meter.
- **Impact:** benchmark evidence for the net-metering persona cannot exercise
  the real export settlement, so a `proxy` answer is all the scoring lane can
  produce.
- **Fix:** replace the proxy with a real counterfactual lane that converts
  F-001 to solar, calls `settle_energy_contracts` at day 365, asserts the
  meter/NAV receivable, then `sell_power_export` and asserts the cash delta.

### F-05 — Low — `sell_power_export` opportunity points at the wrong tool

- **Seam:** `src/farmbench/engine/profit-opportunities.ts:355-360` gives the
  `sell_power_export` opportunity
  `tool: 'settle_energy_contracts'`. The row is reported available as soon as
  an energy site exists (`profit-opportunities.ts:641-646`), before any meter
  kWh.
- **Probe:** after conversion, observation emits
  `{ id: 'sell_power_export', tool: 'settle_energy_contracts',
  label: 'Settle metered power exports at the engine tariff',
  enablingTool: 'settle_energy_contracts' }`.
- **Fix:** gate the row on `exportMeterKwh > 0` and set `tool:
  'sell_power_export'`; keep the `settle_energy_contracts` step as its own
  `energy` opportunity.

### F-06 — Low — Observation hides the export tariff until a power seam exists

- **Seam:** `src/farmbench/engine/observe-views.ts:4157-4158` returns
  `power: null` when `powerSeam === undefined`.
- **Probe:** on a fresh seed-1 farm `observation.infrastructure.power` is
  `null` (`...out:orientation`), while `get_power_status` still reports the
  8 c tariff (`...out:openingPowerStatus`).
- **Fix:** always publish a tariff/meter stub (`exportMeterKwh: 0`,
  `exportTariffCentsPerKwh: 8`, `exportCreditCents: 0`, `exportGridDown:
  false`) in `projectInfrastructureView` so the opportunity is discoverable
  from observation alone.

### F-07 — Low — `POWER_BUY_CENTS_PER_KWH` is named as a buy rate but used as a sale value

- **Seam:** `src/farmbench/engine/power-system.ts:75` documents the constant as
  "retail price for bought electricity", but its only economic use is
  `diversified-enterprises.ts:1164,1186`, where it prices the **contracted
  on-farm share** of generated energy. The farm's actual purchase rate is
  `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12` (`water-rights.ts:104`) plus
  per-right catalog tariffs.
- **Impact:** an agent estimating irrigation energy cost from the published
  `buyCentsPerKwh` (8) under-states the real cost (12 by default).
- **Fix:** re-document the constant as the buyer-side on-farm energy value, and
  publish the effective pumping tariff (`energyCostCentsPerKwh`) in
  `get_water_status`.

### F-08 — Low — A registered generator without an auto-transfer switch silently cannot burn fuel

- **Seam:** `register_infrastructure_asset` installs a generator with
  `grantAutoTransfer: false` (`src/farmbench/tools/registry/infrastructure.ts:245`),
  so `generatorUsable` (`power-system.ts:165`) returns false and an outage
  never burns fuel or restores automation. `buy_automation
  {kind: 'generator_auto_transfer'}` is the path that works.
- **Probe:** `buy_automation` produced `generatorKw: 20, generatorFuelL: 200,
  autoTransfer: true`; a plain registered generator would show
  `autoTransfer: false` and no fuel burn.
- **Fix:** add `enablingTool: 'buy_automation'` to the generator status row
  when `generatorKw > 0 && !autoTransfer`, and note the switch requirement in
  the `register_infrastructure_asset` description.

## What is working (no fix needed)

- `report_grid_outage` / `advancePowerNight` create a real outage, burn fuel
  and post a `utilities` debit; `powerAvailable` truly blocks
  `install_security_control` and nightly automation.
- `settlePowerExport` enforces the engine tariff, rejects caller price and
  quantity in `ignoredArgs`, and settles once behind a ledger once key.
- The export meter is counted in NAV receivables at 8 c/kWh and is auto-settled
  by the year-end Night pass.
- `irrigationEnergyCostCents` has a live caller and posts a balanced
  `utilities`/`cash` entry at irrigation completion.

## Combined fix priority

1. F-01 (wire or retire standalone surplus) — restores the persona loop.
2. F-02 (water status input schema) — exposes the buy tariff before booking.
3. F-03 (dead utility catalog) — removes a misleading dead end.
4. F-04 (non-proxy evidence lane) — makes the result scorable.
5. F-05, F-06, F-07, F-08 — polish and discoverability.

## Implementation status

Implemented and re-verified on 2026-12-31 against the current `src/` tree. Every
finding below is enforced end-to-end; the few pre-existing unrelated test
failures observed while running the narrow suites are recorded in
[verification.md](verification.md).

| Finding | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/registry/diversification.ts` — new `meter_standalone_generation` tool (`creditStandalonePowerSurplus` caller); `get_enterprise_status.standalonePowerSurplus` now `advisory: false` with `enablingTool: 'meter_standalone_generation'`; `src/farmbench/tools/registry/operations.ts` — `get_power_status.standaloneSurplus.enablingTool` / `creditTool`; `src/farmbench/tools/input-schema-fallbacks.ts` — audited `generatedKwh` as honoured; `lat.md/enterprise-economics.md` — advisory-only claim removed | `tests/unit/agent-sales-readiness-v2-net-metering-54.test.ts` F-01 tests (meter 480 kWh, cash +3,840 c, no-seam precondition); `probes/probe-net-metering.v2.seed1.ts#standaloneLoop` (`meterCode OK`, `sellCode OK`, `cashDelta 3840`) | Standalone surplus is now a live metered path instead of an advisory quote; quote and enterprise status point at `meter_standalone_generation` and then `sell_power_export`. Metering without a power seam/grid/capacity returns `PRECONDITION_FAILED` with a named reason. |
| F-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/water.ts` — existing `inputSchema` for `plannedMm`/`plannedAcres` retained; description now names both inputs. The schema was already present in the current tree when re-checked; the stale report claim is now closed. | `tests/unit/agent-sales-readiness-v2-net-metering-54.test.ts` F-02 test; `probe-net-metering.v2.seed1.ts#waterPlan` (`code OK`, `projectedEnergyCostCents 134`) | None beyond the tool description disclosure. |
| F-03 | Medium | Implemented and verified | `src/farmbench/catalog/products.ts` — removed dead `Type.Literal('utility')`; `src/farmbench/catalog/data/products/README.md` — removed the nonexistent `utility.json` row; `tests/unit/catalog/products.test.ts` — stale `utility` expectation removed | `tests/unit/agent-sales-readiness-v2-net-metering-54.test.ts` F-03 schema test (`utility` rejected, `seed` accepted) | `utility` is no longer an admitted product category; the engine-published `POWER_BUY_CENTS_PER_KWH` tariff remains the buy-side reference. |
| F-04 | Medium | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts` — replaced `proxyLens(powerLens(...))` for `54-net-metering-farmer` with `netMeteringExportLens()` (funds a solar conversion, calls `settleEnergyContracts` at day 365, and the careful arm calls `settlePowerExport`; metric `cash`) | `tests/unit/agent-sales-readiness-v2-net-metering-54.test.ts` F-04 test (not proxy, careful cash > control cash, control retains meter); `runLensCounterfactual('54-net-metering-farmer', '3', 1)` → `pass: true`, `cashDeltaCents: 2382712`, distinct hashes, `proxy` absent | The 54 evidence lane now exercises the real conversion → contract → export settlement path rather than a synthetic availability/lot proxy. `docs/reference/scripted-year-baseline.json` still carries the old proxy row and was not regenerated per task instructions (comparability impact recorded below). |
| F-05 | Low | Implemented and verified | `src/farmbench/engine/profit-opportunities.ts` — current tree already gates the row on `exportMeterKwh > 0` and advertises `sell_power_export` when metered (unmetered sites keep `settle_energy_contracts`); no further code change was needed | `probe-net-metering.v2.seed1.ts#exportOpportunity` → `row.tool === 'sell_power_export'` after settlement; existing `tests/unit/metered-export-v6.test.ts` coverage | None beyond the already-present metered-tool advertisement. |
| F-06 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#projectInfrastructureView` — always publishes the power readout (`gridUp`, `seamPresent`, `exportMeterKwh: 0`, `exportTariffCentsPerKwh: 8`, `exportCreditCents: 0`, `exportGridDown: false`) even without a power seam; `src/farmbench/engine/observe.ts` — added optional `seamPresent` to the observation power type | `tests/unit/agent-sales-readiness-v2-net-metering-54.test.ts` F-06 test; `tests/unit/engine/power-seam-view.test.ts` (stale null test updated); `probe-net-metering.v2.seed1.ts#orientation.powerStub` | `observation.infrastructure.power` is never `null`; a virgin farm now discovers the 8 c/kWh tariff and zero meter from observation alone. `seamPresent: false` distinguishes the pre-seam stub from a real power seam. |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/power-system.ts#POWER_BUY_CENTS_PER_KWH` — documented as the buyer-side contracted on-farm energy value and cross-referenced to the pumping tariff; `src/farmbench/tools/registry/water.ts` — `get_water_status` publishes `energyCostCentsPerKwh` per field alongside `projectedEnergyCostCents` | `tests/unit/agent-sales-readiness-v2-net-metering-54.test.ts` F-02 test (`energyCostCentsPerKwh === 12`); `probe-net-metering.v2.seed1.ts#waterPlan` (`12`) | No constant changed; the pumping tariff is now directly discoverable from `get_water_status` instead of being inferred from the power-status buy value. |
| F-08 | Low | Implemented and verified | `src/farmbench/tools/registry/operations.ts#get_power_status` — emits `enablingTool: 'buy_automation'` and `generatorTransferEnablingTool: 'buy_automation'` when a generator exists without an auto-transfer switch; `src/farmbench/tools/registry/infrastructure.ts` — `register_infrastructure_asset` description states the transfer-switch requirement | `tests/unit/agent-sales-readiness-v2-net-metering-54.test.ts` F-08 test; `probe-net-metering.v2.seed1.ts#generatorTransfer` (`autoTransfer false`, `enablingTool buy_automation`) | A hardware-only generator registration now names the switch-install tool in `get_power_status` instead of only reporting `autoTransfer: false`. |

### Stale reference artifact (not regenerated)

- `docs/reference/scripted-year-baseline.json` still holds the pre-implementation
  `54-net-metering-farmer` lens row (`seed: "3"`, `metric: "nav"`,
  `deltaCents: 1195000`, `proxy: true`, old `carefulHash`/`controlHash`). The
  lane now uses `metric: "cash"`, `proxy` absent, and a real export-settlement
  delta. Golden/reference recomputation was forbidden in this task; a future
  `bun run golden:update` / reference regeneration must refresh this row. Until
  then, the 54 lens row is not comparable with the new code.
