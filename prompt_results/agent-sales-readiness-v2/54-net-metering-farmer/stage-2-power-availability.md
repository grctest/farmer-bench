# Stage 2: Power availability — The net-metering farmer

**Stage verdict: works.** `powerAvailable` gates real automation/herd work and export settlement, not merely a status notice.

## Intent from the design docs
`lat.md/land-water.md#Farm utilities` says power availability gates operations. The prompt asks whether `powerAvailable` only emits a notice.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/power-system.ts#powerAvailable` (`:155`) reads the persisted power record and generator state; live callers include `src/farmbench/engine/automation.ts`, `src/farmbench/engine/diversified-enterprises.ts#buildDigester` and `src/farmbench/tools/registry/diversification.ts#sell_power_export`.
- **runtime-probed:** after `report_grid_outage {days:5}`, `powerAvailable(state) === false`, `build_digester` is rejected `PRECONDITION_FAILED` with `reason:"power_unavailable"` and `enablingTool:"buy_automation"`, and `sell_power_export` is rejected `PRECONDITION_FAILED` with `reason:"grid_down"`.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens54.ts`
- Seed: `1`
- Observed ledger delta: cash 0; two state-changing tool paths blocked by the power gate
- Source symbols inspected: `src/farmbench/engine/power-system.ts#powerAvailable`, `src/farmbench/engine/diversified-enterprises.ts#buildDigester`, `src/farmbench/tools/registry/diversification.ts#sell_power_export`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
