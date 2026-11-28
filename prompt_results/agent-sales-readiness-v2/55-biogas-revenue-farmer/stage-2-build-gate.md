# Stage 2: Build gate — The biogas-revenue farmer

**Stage verdict: works.** Herd size and `powerAvailable` genuinely block construction in live state.

## Intent from the design docs
`lat.md/enterprise-economics.md#Diversified enterprises` says a digester needs herd scale; `lat.md/land-water.md#Farm utilities` says power availability gates it.

## What the current source actually does
- **runtime-probed:** 60 layers -> `SCALE_NOT_MET`; after `buy_livestock {speciesId:"layer", head:100}` (160 total) `build_digester` -> OK with `capitalCents:2000000`, `annualRevenueCents:1000000`, `digesterId:"DIGESTER-0-1"`, cash -2,000,000.
- **runtime-probed:** with 160 head but an active `report_grid_outage`, `powerAvailable(state) === false` and `build_digester` -> `PRECONDITION_FAILED` with `reason:"power_unavailable"`, `enablingTool:"buy_automation"`.
- **source-verified:** `src/farmbench/engine/diversified-enterprises.ts#buildDigester:908-925` checks `head < DIGESTER_MIN_HEAD` then `!powerAvailable(state)`; the tool is exposed at `src/farmbench/tools/registry/diversification.ts:362`.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens55d.ts`
- Seed: `1`
- Observed ledger delta: cash -2,000,000 on build; both gates reject with named codes
- Source symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#buildDigester`, `DIGESTER_MIN_HEAD`, `src/farmbench/engine/power-system.ts#powerAvailable`, `src/farmbench/tools/registry/diversification.ts#build_digester`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
