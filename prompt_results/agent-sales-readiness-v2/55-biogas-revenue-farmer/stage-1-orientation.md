# Stage 1 — Orientation

Question: does `buildObservation` surface herd size, power state, digester
status and revenue terms?

## What the docs promise

- `lat.md/enterprise-economics.md` (Diversified enterprises): `buildDigester`
  gates on herd size, `applyDigestate` returns nutrients through the soil path,
  and `get_enterprise_status` publishes the herd gate, flat-revenue flag,
  structure condition, settlement due day and digestate lots.
- `lat.md/land-water.md#Farm utilities`: `powerAvailable` treats grid supply or
  an automatic-transfer generator with fuel as available; `report_grid_outage`
  and `get_power_status` expose the power seam.
- `lat.md/environmental-systems.md#Manure storage and valorization`: the
  manure-storage seam tracks physical fill and export.

## Source trace (`source-verified`)

- Herd size: `buildObservation` publishes `herds` (`src/farmbench/engine/observe.ts#buildObservation`),
  and the digester gate itself reads the sum of `state.livestock[].head`
  (`src/farmbench/engine/diversified-enterprises.ts#buildDigester`, line 1331).
- Power: the observation projects `infrastructure.power` from
  `state.extendedSystems?.power` (`src/farmbench/engine/observe-views.ts`, ~line
  4158). That seam is created lazily by `reportGridOutage`, so on a normal farm
  `powerSeam === undefined` → the block is `null`. `powerAvailable`
  (`src/farmbench/engine/power-system.ts#powerAvailable`, line 268) returns
  `true` when the seam is absent even though the observation publishes nothing.
- Digester status and revenue terms: `sales.energyExport` is built in
  `src/farmbench/engine/observe-views.ts` (~line 2630) only when
  `digesters.length > 0 || exportQuote.exportableKwh > 0`, and it is **pruned**
  by `boundSalesSlices` (`src/farmbench/engine/observe-views-slices.ts`, line
  164) against `SALES_SLICE_CHAR_BUDGET = 900` (line 116); `energyExport` sits at
  position 13 of `SALES_SLICE_PRUNE_ORDER` (line 132), so any farm with a few
  saleable lots loses it.
- `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts`,
  line 460) does return a complete `digesterStatus` block
  (`herdHead`, `requiredHead`, `headShortfall`, `gateMet`, `flatRevenue`,
  `annualRevenueCents`, `settlementDueDay`, `digestateLots`, `enablingTool`).
- `get_profit_levers` (`src/farmbench/engine/profit-opportunities.ts`, lines
  209–214 and 586–587) lists the `digester` opportunity but evaluates
  availability with `state.livestock.length > 0`, not the 100-head gate.

## Probe (`runtime-probed`, seed 1)

| Read | Observed |
|---|---|
| `get_observation` → `herds` | `[{ id: "H-001", head: 60 }]` |
| `get_observation` → `infrastructure.power` | `null` (grid up, no seam) |
| `get_observation` → `sales.energyExport` (before and after build) | `null` |
| `get_observation` → `sales` keys | `saleableLots`, `gradeDiscountLadder`, `assetSales`, `elevator` |
| `sales.assetSales.structures` after build | includes `DIGESTER-0-1` at `resaleValueCents: 1200000` |
| `get_enterprise_status` → `digesterStatus` before build | `herdHead: 60`, `requiredHead: 100`, `headShortfall: 40`, `gateMet: false`, `flatRevenue: true`, `annualRevenueCents: 1000000`, `enablingTool: "buy_livestock"` |
| `get_enterprise_status` → `digesterStatus` after build | `installed: true`, `gateMet: true`, `settlementDueDay: 365`, `enablingTool: "settle_biogas_revenue"` |
| `get_profit_levers` → `opportunityReport` | `digester` entry `available: true` while head is 60 |

## Verdict

**Partial.** `get_enterprise_status` is a complete orientation surface, and herd
size is visible through `observation.herds`. But the primary observation does
not publish power availability (null unless an outage was reported), does not
publish the installed digester's revenue terms or settled-this-year flag
(`sales.energyExport` is pruned by the 900-char budget), and the discovery
report says the digester is available below the herd gate. An agent that only
reads `get_observation` and `get_profit_levers` cannot tell that the digester
exists, what it pays, or that 40 more head are required.

## Fixes

1. Move the digester/energy status out of the budgeted `sales` slices (or add
   `energyExport` to `SALES_SLICE_FLOOR`), so `observation` always carries
   `digesterAnnualRevenueCents`, `settledThisYear` and the enabling tool.
2. Build `observation.infrastructure.power` from `powerAvailable(state)` and
   `powerLoadSheddingPolicy(state)` even when the outage seam is absent.
3. Make `opportunityAvailabilityReport` for `digester` reuse
   `DIGESTER_MIN_HEAD` and report `headShortfall`, matching `buildDigester`.
