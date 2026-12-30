# Stage 3 — Flat revenue and settlement

Question: does `settleBiogasRevenue` pay the flat 1,000,000¢ once per year, reject a duplicate with a specific code, and prevent caller-supplied amounts?

## Result

**Fully functional (source-verified).** The payment is a flat state-derived amount on the installed digester record, guarded by a persisted `lastSettledYearIndex` and a ledger once key. Callers cannot supply the payment amount.

## Evidence matrix

| Layer | Detail | Exact source | Evidence class |
|---|---|---|---|
| Registration | one entry, order 134, `settle_biogas_revenue`, domain `markets`, phase `M/A/E` | `diversification.ts:386-418` | source-verified |
| Schema | generated closed fallback schema; handler reads no args; no amount/price property honoured | `registry.ts:455-500`; `tool-validation.ts:252-327` | source-verified |
| Handler | `settleBiogasRevenue(state, state.clock)`; ignores args; publishes flat and coproduct legs separately | `diversification.ts:392-417` | source-verified |
| Installed check | no digester → `PRECONDITION_FAILED` with `enablingTool:'build_digester'` | `diversified-enterprises.ts:1471-1479` | source-verified |
| Herd re-check | head < 100 → `SCALE_NOT_MET` (`requiredHead`, `currentHead`, `enablingTool:'buy_livestock'`) | `diversified-enterprises.ts:1481-1492` | source-verified |
| Power re-check | `!powerAvailable(state)` → `PRECONDITION_FAILED` (`reason:'power_unavailable'`) | `diversified-enterprises.ts:1493-1504` | source-verified |
| Once-per-year guard | `digester.lastSettledYearIndex === clock.yearIndex OR hasLedgerOnceKey(ledger, 'biogas-settlement:<lifecycle>:<year>')` → `ALREADY_SETTLED` | `diversified-enterprises.ts:1505-1512`; `540-547` | source-verified |
| Flat payment posting | debit `cash` 1,000,000 / credit `other_income` 1,000,000 with the biogas once key | `diversified-enterprises.ts:1518-1533` | source-verified |
| Coproduct postings | digestate inventory debit/other_income credit; production-cost and handling-cost debits to `fertilizer` against `cash` | `diversified-enterprises.ts:1534-1580` | source-verified |
| Persistence | `inventory` lot appended; `lastSettledYearIndex` stamped; `finance.cashCents` re-read from ledger | `diversified-enterprises.ts:1582-1625` | source-verified |
| Response data | `flatRevenue: true`, `annualRevenueCents`, `feedstockHead`, `digestateKg`, `digestateValueCents`, `digestateCostCents`; wrapper adds `revenueCents`, `flatCashCents`, `digestateCoproductCents`, `coproductInventoryCents` | `diversified-enterprises.ts:1581-1592`; `diversification.ts:397-416` | source-verified |
| Caller authority | payment is `digester.annualRevenueCents` from the installed record; no arg is read; a caller amount cannot change the payout | `diversified-enterprises.ts:1519-1531` | source-verified |
| Duplicate result code | `ALREADY_SETTLED` is a registered tool code and classifies as a non-fatal rejection | `tool-codes.ts:156`, `762+`, `1028`; `registry-types.ts:434-452` | source-verified |
| Year boundary | once key includes `clock.yearIndex`, so a second year's settlement is allowed once and creates a new `DIGESTATE-<id>-<year>` lot | `diversified-enterprises.ts:544-547`, `1580` | source-verified |
| Error non-destructiveness | every guard returns before posting; the tool returns the original state on `!ok` | `diversification.ts:394-396` | source-verified |

## Caller-forged payment

The tool has no honoured amount/price argument. A caller-supplied `amountCents` or `revenueCents` cannot change the payout because the handler ignores `args` entirely and reads `digester.annualRevenueCents` from persisted state. Because the dispatch schema for generated `markets` tools is the broad closed domain schema (`validationSchemaFor('markets', true)`), a known key such as `amountCents` passes AJV and is silently ignored rather than echoed as `ignoredArgs` — that is F-BG-06 (Low); it is not a money-mint path.

## Cadence / deadline

Settlement is allowed on any day of a crop year, once per `yearIndex`. There is no day gate and no "due" enforcement; `settlementDueDay` is informational (F-BG-05). For a single 365-day run (yearIndex 0), the agent can receive exactly one annual payment.

## Notes

- Committed tests assert the same contract (`tests/unit/engine/enh-energy-lifecycle.test.ts:314-345`, `tests/energy-settlement.test.ts`), but that is committed-artifact evidence only — it is not proof of today's runtime behaviour.
- No runtime probe was executed; every claim above is source-verified.