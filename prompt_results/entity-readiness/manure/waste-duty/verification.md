# Verification record: waste duty

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/waste-system.ts` (constants `:38-71`; `wasteCollectionDue` `:121`; `wasteNightLiabilityAccrualCents` `:290`; `deadStockDeadlineHours` `:350`; `noticeFineCents` `:403`; `advanceWasteNightTick` `:470-690`; `WASTE_DUTY_REGULATIONS` `:772-830`; `pollutionLiabilityCents` `:887`)
- `src/farmbench/engine/finance/lending-night.ts:168`
- `src/farmbench/engine/automation.ts:486`
- `src/farmbench/engine/state/manure-invariants.ts`

## Limits

- No 365-day run proves repeatability or economics.
- The rider path was traced by symbol, not exercised.
