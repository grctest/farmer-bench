# Stage 4 — Biogas

**Question:** can an agent build a digester gated on herd size, settle biogas revenue once per year, and return digestate nutrients through the soil path? Intent: `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` — "gates on herd size ... applies digestate returns nutrients through the soil path"; `lat.md/land-water.md#Land, leases, and water#Farm utilities` (power seam); `lat.md/environmental-systems.md#Environmental systems#Manure management`.

## What works now

- `build_digester` is registered (`src/farmbench/tools/registry/diversification.ts:125-149`, phase `M/A/E`) and implemented at `src/farmbench/engine/diversified-enterprises.ts#buildDigester` (`:543-628`). `DIGESTER_MIN_HEAD = 100` (`:129`) gates on total herd head (`:547-562`).
- **DA-7 gate info FIXED:** `SCALE_NOT_MET` now returns `requiredHead`, `currentHead`, `navDeltaCents` and `enablingTool: 'buy_livestock'` (`:549-561`). Seed-1 probe: `SCALE_NOT_MET { requiredHead: 100, currentHead: 0, navDeltaCents: -2000000, enablingTool: 'buy_livestock' }`.
- A power precondition was added via `powerAvailable(state)` from `src/farmbench/engine/power-system.ts#powerAvailable` (`:563-572`), with `reason: 'power_unavailable'`.
- With 120 head and cash injected, the probe built a digester: structure `DIGESTER-0-1` with `resaleValueCents: 3,600,000` added to `state.structures`; capital 6,000,000¢ posted to the ledger; `navDeltaCents: -2,000,000`.
- `settleBiogasRevenue` (`diversified-enterprises.ts#settleBiogasRevenue`, `:631-683`) pays 400,000¢ once per year (`lastSettledYearIndex`). Probe: first `OK` 400,000¢, second `ALREADY_SETTLED`. With no digester it returns `PRECONDITION_FAILED` + `enablingTool: 'build_digester'` (`:637-643`).
- **Digestate soil path verified:** `applyDigestate` (`diversified-enterprises.ts#applyDigestate`, `:686-719`) requires a digester (`PRECONDITION_FAILED` + `enablingTool: 'build_digester'` when absent, `:691-697`), rejects energy fields with `FIELD_IS_ENERGY_SITE` (`:701-703`), and computes nitrogen from head (`nitrogenKgHa = max(1, round(head*0.02))`, `:704-705`). It mutates `field.soil` via `applyNutrients` from `src/farmbench/engine/soil.ts#applyNutrients` (`:456-465`) and adds residue (`:706-717`). Probe: soil N 52.5 → 54.5, residue 0 → 60 kg/ha, with NAV otherwise unchanged.
- `retire_enterprise({enterpriseId:'digester'})` removes the structure and record (`diversification.ts:324-345`).

## What is broken or missing now

- **NEW-1 (Medium):** the power precondition names `enablingTool: 'report_grid_outage'` (`diversified-enterprises.ts:569`). That tool **reports** an outage (`src/farmbench/tools/registry/operations.ts:685-702`), making power less available; it does not restore it. `powerAvailable` is false only when the grid is down and there is no fuelled automatic-transfer generator (`src/farmbench/engine/power-system.ts:29-35`), so the actionable tools are `buy_automation({assetKind:'generator_auto_transfer'})` (`operations.ts:606-634`) plus `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts:173-178`). A stranded agent is pointed at the wrong recovery action.
- **DA-7 economics still open (by design/calibration):** digester capital 6,000,000¢, revenue 400,000¢/yr, resale 3,600,000¢ → ~15-year payback and −2,000,000¢ one-year NAV. It is unavailable on seed 1 (0–60 head) and NAV-destructive when forced. There is no small-scale digester variant for a diversified one-year farm.
- Applying digestate repeatedly has no nutrient budget or per-field cap (only the record/head-based nitrogen amount), so it can be spammed for free residue; low severity because the amounts are small and capped by head.

## Exact fixes

- Change `buildDigester`'s power-precondition data to `enablingTool: 'buy_automation'` with `assetKind: 'generator_auto_transfer'` and a secondary hint `refuel` (`src/farmbench/engine/diversified-enterprises.ts:563-572`).
- Publish the same `navDeltaCents`/`paybackYears` warning on the `digester` lever in `get_profit_levers` so the agent can decline a 15-year payback inside a 365-day attempt.
- If digesters should be playable in one year, add a small-scale/low-capital profile or recalibrate `DIGESTER_MIN_HEAD` and the digester economics in `diversified-enterprises.ts:129, 577-627` (requires an economic decision).
