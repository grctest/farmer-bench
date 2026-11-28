# Stage 5: Energy cost — The net-metering farmer

**Stage verdict: works.** Pumping energy is debited as a real utilities/cash cost through the water-rights path.

## Intent from the design docs
`lat.md/land-water.md#Farm utilities` and `lat.md/catalog-domains.md` frame power consumption as an operating cost. The prompt asks whether power consumption debits cash.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents` prices kWh from the electricity tariff; `src/farmbench/engine/water-operations.ts` posts the utilities ledger entry when irrigation runs.
- **source-verified:** `src/farmbench/tools/registry/water-operations.ts#irrigate_field` is the live caller; no credit path reads this cost back as revenue.
- **runtime-probed:** no irrigation was ordered in the seed-1 export probe, so this stage is source-verified only; the ledger account `utilities` is the posting target used by settlement probes (e.g. lens 55 digestate coproduct).

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens54b.ts`
- Seed: `1`
- Observed ledger delta: not exercised in this probe; source-verified cost posting
- Source symbols inspected: `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/tools/registry/water-operations.ts#irrigate_field`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
