# Stage 1: Orientation — The biogas-revenue farmer

**Stage verdict: works-with-gap.** Herd size, power state and digester status are observable; the annual-revenue readout reports a NAV delta instead of the published 1,000,000c contract.

## Intent from the design docs
`lat.md/enterprise-economics.md#Diversified enterprises` states digester capital and annual revenue; `lat.md/environmental-systems.md#Manure storage and valorization` covers digestate return; `lat.md/land-water.md#Farm utilities` covers the power gate.

## What the current source actually does
- **runtime-probed:** seed 1 fresh observation publishes `sales.energyExport.digesterAnnualRevenueCents:200000`, while `get_enterprise_status` and `src/farmbench/engine/diversified-enterprises.ts:283-284` publish `DIGESTER_ANNUAL_REVENUE_CENTS = 1000000`. The 200,000c figure is `digesterNavDeltaCents()` (F-03).
- **source-verified:** `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts:1064-1069` build the slice; herd head and power availability are read by `src/farmbench/engine/diversified-enterprises.ts#buildDigester` (`:908-925`).
- **runtime-probed:** `build_digester` on the seed-1 60-head layer herd is rejected `SCALE_NOT_MET` with `requiredHead:100` and `enablingTool:"buy_livestock"` — the gate is visible through a named rejection.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens55c.ts`
- Seed: `1`
- Observed ledger delta: cash 0; observation reports 200,000c where 1,000,000c is published
- Source symbols inspected: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts:1064-1069`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTER_ANNUAL_REVENUE_CENTS`, `#digesterNavDeltaCents`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
