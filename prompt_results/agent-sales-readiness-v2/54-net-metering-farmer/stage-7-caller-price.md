# Stage 7: Caller price — The net-metering farmer

**Stage verdict: works-with-gap.** Caller price, tariff and kWh arguments are explicitly reported as ignored; the engine tariff is authoritative but hard-coded.

## Intent from the design docs
`lat.md/enterprise-economics.md#Final energy settlement guards` says caller prices must not mint revenue.

## What the current source actually does
- **runtime-probed:** `sell_power_export {priceCents:1, tariffCentsPerKwh:1, exportKwh:1}` with a live meter still pays `creditCents:68056` at `tariffCentsPerKwh:8` and echoes `ignoredArgs:["priceCents","tariffCentsPerKwh","exportKwh"]`.
- **source-verified:** `src/farmbench/tools/registry/diversification.ts:254-258` and `:318-322` build the ignored-args list; `src/farmbench/engine/power-system.ts#powerExportQuoteCents` (`:441`) uses `POWER_EXPORT_CENTS_PER_KWH = 8` (`:48`).
- **source-verified:** catalog publishes 12c/kWh, so the engine quote is authoritative but does not equal the validated catalog price — recorded as F-01.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens54b.ts`
- Seed: `1`
- Observed ledger delta: cash +68,056 despite forged price/tariff/kWh; ignoredArgs echoed
- Source symbols inspected: `src/farmbench/engine/power-system.ts#powerExportQuoteCents`, `POWER_EXPORT_CENTS_PER_KWH`, `src/farmbench/tools/registry/diversification.ts#sell_power_export`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
