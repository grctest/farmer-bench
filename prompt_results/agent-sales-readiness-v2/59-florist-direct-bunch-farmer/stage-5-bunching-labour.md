# Stage 5: Bunching labour — The florist-direct-bunch farmer

**Stage verdict: works.** Bunching labour is debited to cash as a real cost from a live hourly constant.

## Intent from the design docs
`lat.md/marketing-channels.md#Marketing channels#Direct channels` describes labour per unit; the prompt asks whether `DIRECT_LABOUR_CENTS_PER_HOUR` is a live wage rather than a dead literal.

## What the current source actually does
- **runtime-probed:** 10 bunches × 2 min = `labourCents:600` posted to the `labor` account; cash moved +1,000 revenue -600 labour = +400.
- **source-verified:** `src/farmbench/engine/direct-channels.ts#directLabourCostCents:129` defaults to `DIRECT_LABOUR_CENTS_PER_HOUR = 1800` (`:12`) and is called at `src/farmbench/tools/registry/market-channels.ts:948-949` with `channel.labour_minutes_per_unit`.
- **source-verified:** the wage is loaded through `src/farmbench/catalog/loader.ts` wage tables for other labour paths; on this channel the constant is the authoritative published rate.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59b.ts`
- Seed: `1`
- Observed ledger delta: cash +400 net; labor account +600
- Source symbols inspected: `src/farmbench/engine/direct-channels.ts#directLabourCostCents`, `#DIRECT_LABOUR_CENTS_PER_HOUR`, `src/farmbench/tools/registry/market-channels.ts:948-980`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
