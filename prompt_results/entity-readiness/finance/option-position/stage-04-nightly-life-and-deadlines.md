# Stage 4 — Nightly life and deadlines (`option position`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Systems | `advanceFinancialLifecycles` called by the finance Night opener (`lat.md/finance.md:51-53`), forwards option settlement and margin calls. |
| Engine | `optionExpired` (`options.ts:443-452`), `settleOptionPosition` at engine mark (`:86-132` of `financial-lifecycle.ts`), `optionSettlementCashFlowCents` (`:93`), `optionMarginCallCents` / `optionMaintenanceMarginPct` (`:155-206`). |
| Deadlines | Position `expiresYearIndex`/`expiresDay` persisted; expiry day reached → automatic exercise/expiry at the current mark. |
| State/invariants | Advanced-systems invariants bound option fields; no duplicate settlement for already-closed positions. |
| Observation/alert | Notices for auto-settlement and margin calls (`financial-lifecycle.ts:139,200`). |
| Ledger/NAV | Auto-settlement and margin calls post balanced legs through the same helpers as the tool path. |
| Symbols | `financial-lifecycle.ts#advanceFinancialLifecycles:62-206`; `options.ts#optionExpired/#optionMarginCallCents`. |

**Evidence matrix:** prompt's claim that `optionSettlementCashFlowCents` is live in `financial-lifecycle.ts` — source-verified (`:24,93`). Night auto-settlement and margin-call wiring — source-verified.

**No finding at this stage** beyond OP-01 (caller-set expiry changes when the Night lifecycle fires). **Regressions:** positive — an expired in-the-money long auto-exercises at the engine close once; negative — a closed position is not settled again on later Nights.
