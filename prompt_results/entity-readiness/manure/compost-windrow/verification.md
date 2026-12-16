# Verification record: compost windrow

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/manure-storage.ts` (`COMPOST_*` `:102-109`; `MAX_COMPOST_WINDROWS` `:112`; Night cure `:640-682`; `buildCompostPile` `:862`; `turnCompost` `:936`; `applyFinishedCompost` `:985`; `manureAlerts` `:1169`)
- `src/farmbench/engine/finance-system.ts:186`
- `src/farmbench/engine/soil-amendments.ts#applySoilAmendment`, `src/farmbench/engine/manure-application.ts#manureSetbackCheck`, `#manureWinterSpreadAssessment` (by symbol)
- `src/farmbench/engine/state/manure-invariants.ts`

## Limits

- No 365-day run proves mass balance across the year boundary or economics.
