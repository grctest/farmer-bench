# Stage 7 — Failure modes and recovery

Question: are an insufficient herd, insufficient cash, a duplicate build or settlement, a caller-forged payment and a blocked digestate application each rejected specifically, non-destructively and recoverably?

## Result

**Fully functional (source-verified).** Every failure returns a registered code with structured data and an `enablingTool`, posts nothing, and returns the original state. Recovery actions are specific and reachable. Two mild friction items are F-BG-05 and F-BG-06.

## Failure matrix

| Failure | Tool | Code | Data / enabling path | Destructive? | Exact source | Evidence class |
|---|---|---|---|---|---|---|
| Herd below 100 (build) | `build_digester` | `SCALE_NOT_MET` | `requiredHead:100`, `currentHead`, `navDeltaCents`, `enablingTool:'buy_livestock'` | no | `diversified-enterprises.ts:1335-1349` | source-verified |
| Herd below 100 (settle) | `settle_biogas_revenue` | `SCALE_NOT_MET` | same shape, `enablingTool:'buy_livestock'` | no | `diversified-enterprises.ts:1481-1492` | source-verified |
| Power unavailable (build) | `build_digester` | `PRECONDITION_FAILED` | `reason:'power_unavailable'`, `enablingTool:'buy_automation'`, `secondaryEnablingTool:'refuel_generator'` | no | `diversified-enterprises.ts:1350-1362` | source-verified |
| Power unavailable (settle) | `settle_biogas_revenue` | `PRECONDITION_FAILED` | same | no | `diversified-enterprises.ts:1493-1504` | source-verified |
| Insufficient cash | `build_digester` | `INSUFFICIENT_FUNDS` (canonical alias of `INSUFFICIENT_CASH`) | `requiredCents:2000000`, `cashCents`, `annualRevenueCents` | no | `diversified-enterprises.ts:1368-1377`; `tool-codes.ts:59` | source-verified |
| Duplicate build | `build_digester` | `ALREADY_BUILT` | no `data`; existing record unchanged | no | `diversified-enterprises.ts:1363-1367`, `1388-1396` | source-verified |
| Duplicate settlement (same year) | `settle_biogas_revenue` | `ALREADY_SETTLED` | no `data`; `lastSettledYearIndex` already set | no | `diversified-enterprises.ts:1505-1512` | source-verified |
| Caller-forged payment | `settle_biogas_revenue` | not honoured | handler ignores args; payout is `digester.annualRevenueCents` | n/a | `diversified-enterprises.ts:1467-1533`; `diversification.ts:392-417` | source-verified |
| Settle with no digester | `settle_biogas_revenue` | `PRECONDITION_FAILED` | `enablingTool:'build_digester'` | no | `diversified-enterprises.ts:1471-1479` | source-verified |
| Apply with no digester | `apply_digestate` | `PRECONDITION_FAILED` | `enablingTool:'build_digester'` | no | `diversified-enterprises.ts:1827-1833` | source-verified |
| Apply to unknown field | `apply_digestate` | `UNKNOWN_FIELD` | no data | no | `diversified-enterprises.ts:1835-1837` | source-verified |
| Apply to energy field | `apply_digestate` | `FIELD_IS_ENERGY_SITE` | no data | no | `diversified-enterprises.ts:1838-1840` | source-verified |
| Duplicate same-day apply | `apply_digestate` | `ALREADY_APPLIED` | `fieldId`, `lastDigestateDay`, `lastDigestateYearIndex`, `enablingTool:'get_fields'` | no | `diversified-enterprises.ts:1841-1858` | source-verified |
| No digestate lot | `apply_digestate` | `INVENTORY_SHORT` (engine `NO_DIGESTATE_INPUT`) | `enablingTool:'settle_biogas_revenue'`, `engineCode:'NO_DIGESTATE_INPUT'` | no | `diversified-enterprises.ts:1859-1870`; `diversification.ts:425-455` | source-verified |
| Retire with no digester | `retire_enterprise` | `NOT_FOUND` | `{target}` | no | `diversified-enterprises.ts:1648-1651` | source-verified |
| Retire cannot cover payable | `retire_enterprise` | `INSUFFICIENT_FUNDS` | `requiredCents`, `cashCents`, `realizedProceedsCents`, `enablingTool:'borrow_operating_line'` | no | `diversified-enterprises.ts:1684-1703` | source-verified |
| Pledged digester | `retire_enterprise` | `SALE_REQUIRES_LIEN_RELEASE` | `enablingTool:'pay_off_lien'` | no | `diversified-enterprises.ts:1665-1683` | source-verified |

## Code registration and status

All of the codes above are registered (`SCALE_NOT_MET`, `ALREADY_BUILT`, `ALREADY_SETTLED`, `ALREADY_APPLIED`, `INVENTORY_SHORT`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS`, `UNKNOWN_FIELD`, `FIELD_IS_ENERGY_SITE`, `NOT_FOUND`, `SALE_REQUIRES_LIEN_RELEASE`), so `toolStatusForCode` maps them to `rejected` rather than `HARNESS_ERROR` (`tool-codes.ts:1028`; `registry-types.ts:434-452`). `NO_DIGESTATE_INPUT` is translated by the tool layer because the raw value is a domain rejection code (`tool-codes.ts:632`, `914`).

## Caller-forged payment detail

The dispatcher validates against the broad closed `markets` validation schema and then `unsupportedToolArgs` only considers keys declared in the tool's `inputSchema` (`tool-validation.ts:134-160`). Because `settle_biogas_revenue`'s generated schema declares no amount key, a caller-supplied `amountCents` passes AJV and is silently ignored; the payout remains state-derived. Secondary risk (F-BG-06): there is no `ignoredArgs` echo (unlike `sell_power_export`), so the caller is not told the value was discarded — but no money moves differently.

## Non-destructive recovery

Every branch returns before any `postLedgerEntry` call and the tool wrapper returns the original `state` on `ok:false` (`diversification.ts:376-383`, `394-396`, `432-441`). The dispatcher phases out a repeated identical failure after two attempts with `LIMIT_REACHED` (`dispatcher.ts:1322-1338`), which is generic behaviour, not a digester-specific lock.

No runtime probe was executed; every claim is source-verified.