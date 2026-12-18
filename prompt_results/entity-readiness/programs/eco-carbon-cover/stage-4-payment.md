# Stage 4: Payment

Verdict: **Partial** · Evidence class: **source-verified** · No runtime probe.

Question: does `ecosystemCreditPaymentCents` pay once per acre-year with no caller price and a ledger entry surviving a tick?

## Complete trace

- **Public tool / exact schema.** `settle_ecosystem_credits` — `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool`, order 125, name `:2297`, domain `ecosystem_markets`, action `settle`, phase `'*'`, no hand-written schema (provider keys from the generated fallback table include `recordId`, `action`, common ids; **no price key**). Description at `:2301-2302`. Included once at `advancedSystemsToolEntries:3099`. No prerequisite → reachable from opening state; phase `'*'` includes night but dispatcher night mutations are gated separately (`lat.md/tools#Dispatcher sessions`).
- **Availability / guards.** `UNKNOWN_RECORD` (`:2308-2310`); `NOT_VERIFIED` unless `status === 'verified'` (`:2311-2313`); `ALREADY_SETTLED` via `ecosystemCreditsSettled` typed/note marker (`:2314-2316`); `PROGRAM_CONFLICT` using `record.fieldId` and `lastVerificationYearIndex ?? startedYearIndex` (`:2317-2335`); `UNKNOWN_PROGRAM` (`:2340-2346`); `ALREADY_SETTLED` via `hasLedgerOnceKey(ledger, ecosystemSettlementOnceKey(record))` (`:2347-2350`); `NOTHING_TO_SETTLE` for non-positive payment (`:2351-2354`). All codes registered in `src/farmbench/tools/tool-codes.ts`.
- **Handler → engine mutation.** `paymentCents = ecosystemSettlementCents(record, program)` (`:2351`, definition `ecosystem-markets.ts#ecosystemSettlementCents:416-427`), which for a supplied program calls `ecosystemCreditPaymentCents(program, creditsIssued)` (`:931-939`) using catalog `credit_price_cents`; no caller price is read. Balanced posting `cash` debit / `other_income` credit (`:2355-2372`), `finance.cashCents = accountBalanceCents(ledger,'cash')`, record replaced with `ecosystemSettlementMarker` (`:2373`, definition `:434-444`) which stamps `note: 'credits settled'`, `settledYearIndex`, `settledDay`.
- **Once-per-acre-year key.** `ecosystemSettlementOnceKey` (`ecosystem-markets.ts:457-472`) is `ecosystem:<fieldId>:<yearIndex>` when both are present, falling back to the record id; the default year is `lastVerificationYearIndex ?? startedYearIndex`. Verified records on the same field and verification year therefore share one key, so the second explicit settlement is refused and the second Night posting is skipped (`hasLedgerOnceKey`). This closes the prior cash double-payment path (EC-01 partially resolved).
- **Scheduler / Night callers.** Two live Night paths:
  1. `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (`:246-296`) settles at `ecosystemRecordExpired` using catalog program price and the same once key, emits `ECOSYSTEM_CREDITS_SETTLED` notice with `ecosystemSettlementNoticeId`.
  2. `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (`:316-324`) calls `expireEcosystemRecordsForState` (`ecosystem-markets.ts:834-928`), which settles using the stored `settlementQuoteCents` and the same once key. Both are no-ops unless a record newly expires, and the once key prevents duplicate posting across paths.
- **Expiry reachability.** `addYears(yearIndex, day, contractYears)` (`ecosystem-markets.ts:1022-1028`) yields year+1 for the season option; a 365-day run never reaches it, so Night auto-settlement is unreachable in one season (EC-06). In-season payment is only via the explicit tool.
- **Persisted state / invariants.** Ledger posting with completion key; `record.settledYearIndex/Day` paired (invariant `invariants-advanced-systems.ts:1082-1088`); `assertLedgerBalanced` watches once-key uniqueness (`lat.md/invariants#Advanced systems`). Cash is a projection of the ledger (`lat.md/finance#Ledger`), so the payment survives a tick unless a later posting changes it.
- **Observation.** `ECOSYSTEM_CREDITS_SETTLED` notice, `get_ecosystem_markets`, sales slice (`observe-views.ts:1803-1821`), profit lever `sell_ecosystem_credits → settle_ecosystem_credits` (`src/farmbench/engine/profit-opportunities.ts:360-364`).
- **NAV.** Once settled, `ecosystemCreditsSettled(record)` is true, so `ecosystemNavCents` (`ecosystem-markets.ts:942-951`) and `ecosystemCreditsNavCents` (`:747-766`) return zero; value is now cash.

## Evidence matrix

| Gate | What current source shows | Symbol | Evidence class |
|---|---|---|---|
| Exposed | One `settle_ecosystem_credits` entry; no caller price key; phase `'*'` | `advanced-systems.ts:2294-2302`, `:3099` | source-verified |
| Reachable | Verified status, catalog program, CRP gate, cash-free posting path | `advanced-systems.ts:2311-2354` | source-verified |
| Executed | Catalog-priced balanced posting + typed settlement marker | `advanced-systems.ts:2355-2392`; `ecosystem-markets.ts:416-444`, `:931-939` | source-verified |
| Effective | Cash increases by exactly `creditsIssued × credit_price_cents`; record marked settled | `ecosystem-markets.ts:931-939`, `:434-444` | source-verified |
| Observable | Notice + read tool + sales slice + registered result codes | `ecosystem-markets.ts:886-896`; `observe-views.ts:1803-1821`; `tool-codes.ts` | source-verified |
| Settled / durable | Field-year once key shared by explicit and both Night paths; paired year/day invariant | `ecosystem-markets.ts:457-472`, `:868-869`; `invariants-advanced-systems.ts:1082-1088` | source-verified |
| Repeatable / economical | Re-settle returns `ALREADY_SETTLED`; Night window beyond 365-day horizon | `advanced-systems.ts:2314-2316`, `:2347-2350`; `ecosystem-markets.ts:1022-1028` | source-verified (EC-06) |

## Notes / residual findings

- Cash double-payment through two records on one field is **not** reachable in current source: `ecosystemSettlementOnceKey` is field-year keyed and is re-checked by both Night paths and the explicit tool. However, duplicate enrollment can create two verified records whose NAV is counted twice **before** the first settlement (see EC-01).
- **EC-06 (Medium):** term-end Night settlement is outside a 365-day run even for the one-season option, and the contract-end deadline is published in year+1 (beyond the 60-day observation horizon), so the agent only has the explicit settle tool as an in-season path.
- **EC-05 (Medium):** the off-balance-sheet NAV bucket subtracts the registry fee a second time (stage 5), so the pre-settlement value disagrees with the cash the tool will pay.
- No runtime probe: the ledger posting and once-key behaviour are source-derived, not executed.

Findings: [EC-01, EC-05, EC-06](../findings-and-fixes.md).
