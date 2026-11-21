# Stage 4 — Biogas (digester and digestate)

The biogas leg is fully wired at the engine level: a herd-size gate, a once-per-year revenue settlement and digestate that genuinely returns nutrients through the soil path. Its problems are reachability and one-year economics, not missing plumbing.

## Intended behavior

`lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` states `buildDigester` "gates on herd size and `applyDigestate` returns nutrients through the soil path". `lat.md/environmental-systems.md#Environmental systems#Manure management` and `lat.md/land-water.md#Land, leases, and water#Farm utilities` provide the nutrient and power context; `src/farmbench/engine/soil.ts#applyNutrients` is the shared mutation path. `DIGESTER_MIN_HEAD = 100` is published in `src/farmbench/engine/diversified-enterprises.ts:126-127`.

## What works now

- All three tools (`build_digester`, `settle_biogas_revenue`, `apply_digestate`) are registered at phase `M/A/E` with usable schemas (`src/farmbench/tools/registry/diversification.ts:102-161`); `apply_digestate` exposes `fieldId`/`field_id` in the fallbacks.
- **Herd gate is real:** `buildDigester` sums all herd head and returns `SCALE_NOT_MET` below 100 head and `ALREADY_BUILT` if one exists (`diversified-enterprises.ts:416-421`). The seed-1 probe returned `SCALE_NOT_MET` (60 head at day 1 in v1; 0 head by day 200 in the current probe).
- **Real settlement:** with a qualifying herd, `buildDigester` posts 6,000,000¢ capital, appends a `DigesterState` (400,000¢/yr) and a 3,600,000¢-resale structure (`:422-463`). `settleBiogasRevenue` posts `cash`/`other_income` once per year and stamps `lastSettledYearIndex`; a second call returns `ALREADY_SETTLED` (`:466-513`).
- **Digestate really returns nutrients:** `applyDigestate` requires a digester (`PRECONDITION_FAILED`, `:521-523`), refuses energy fields (`FIELD_IS_ENERGY_SITE`, `:527-529`), computes `nitrogenKgHa = max(1, round(head × 0.02))`, calls `applyNutrients(field.soil, { nitrogenKgHa })` (`src/farmbench/engine/soil.ts:456-465`) and adds `head × 0.5` residue kg/ha (`:530-536`), stamping `lastDigestateDay`/`lastDigestateYearIndex` when not Night (`:537-542`; fields declared at `src/farmbench/engine/state/field-state.ts:192-193`). This is a real state mutation, not a notice.
- The digester structure is summed into NAV by the same `state.structures` fold as energy (`src/farmbench/engine/scoring.ts:112-117`).

## What is broken or missing now

- **DA-7 (Medium, STILL OPEN): reachability and one-year economics.** `DIGESTER_MIN_HEAD = 100` (`diversified-enterprises.ts:127`) is unchanged; seed 1 starts with 60 head and has 0 by day 200 in the current probe, so the lever is unreachable without buying animals (production the brief puts out of scope except as a gate). Even when reachable, capital is 6,000,000¢, annual revenue 400,000¢ (15-year payback) and resale 3,600,000¢, so building destroys ~2,400,000¢ of NAV. `get_profit_levers` only says "requires a qualifying herd" (`src/farmbench/engine/profit-opportunities.ts:125-129`) and the `SCALE_NOT_MET` result data is empty (`diversification.ts:111-116`).
- **No power dependency.** Neither construction nor operation checks `powerAvailable`/`advancePowerNight` (`src/farmbench/engine/power-system.ts`); `diversified-enterprises.ts` imports no power module. `lat.md/land-water.md#Land, leases, and water#Farm utilities` presents power as a general farm seam, so an outage-immune digester is a realism gap, not a blocker.
- **No enabling tool on failures.** `settle_biogas_revenue` returns `PRECONDITION_FAILED` when no digester exists (`diversified-enterprises.ts:471-473`) and `build_digester` returns `SCALE_NOT_MET` (`:416-417`), neither naming `buy_livestock` or `build_digester`.

## Exact fixes

1. Include `requiredHead`, `currentHead`, `navDeltaCents` and `enablingTool: 'buy_livestock'` in `SCALE_NOT_MET` data (`diversification.ts:111-116`) and in the `digester` lever (`profit-opportunities.ts:125-129`).
2. Gate construction/operation on `powerAvailable(state)` from `src/farmbench/engine/power-system.ts` and surface an outage notice, matching the power seam used by protected cultivation.
3. Publish a digester revenue-share or shorter-payback profile, or explicitly mark it as a multi-year-only lever so a 365-day agent does not waste rounds on it.
4. Add `enablingTool: 'build_digester'` to the `PRECONDITION_FAILED` data in `settle_biogas_revenue`.

**Evidence:** seed-1 `SCALE_NOT_MET` and `PRECONDITION_FAILED` probes; `diversified-enterprises.ts:411-545`; `soil.ts:456-465`; `scoring.ts:112-117`. See [findings-and-fixes.md](findings-and-fixes.md) DA-7.
