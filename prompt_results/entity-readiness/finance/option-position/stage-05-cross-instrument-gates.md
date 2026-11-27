# Stage 5 — Cross-instrument gates (`option position`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Engine | `lienSaleGuard`/`pledgedSaleAllowed` (`lender.ts:661-691`); 7 `LENDER_COVENANTS` with thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢ and `COVENANT_CHECK_DAY = 306` (`lender.ts:66-88`); `covenantResults` evaluates them (`:330-385`). |
| Scheduler/Night | `covenantsNight` evaluates against `computeNav(next).total` (`finance/lending-night.ts:163-189`). |
| Options-specific risk | `optionMarginCents` short margin from catalog `margin_pct` (`options.ts:186-198`); `OPTION_MAINTENANCE_MARGIN_RATE = 0.2` (`:335`) above posted margin; `optionMarginCallCents` (`:490-509`); live Night margin calls (`financial-lifecycle.ts:155-206`). |
| State/invariants | Positions/margins bounded by advanced-systems invariants. |
| Observation/alert | Margin calls emit notices with disclosed shortfall. |
| Ledger/NAV | Margin debit/credit legs balanced; no free cash. |
| Symbols | `lender.ts#lienSaleGuard/#COVENANT_THRESHOLDS`; `options.ts#OPTION_MAINTENANCE_MARGIN_RATE`; `financial-lifecycle.ts` margin-call block. |

**Evidence matrix:** published covenant constants and lien gate — source-verified; maintenance-margin seam live — source-verified; sale outlets calling the lien guard — source-verified.

**No finding at this stage.** **Regressions:** positive — an adverse mark triggers a margin call of the published shortfall; negative — a long position posts no margin and cannot be called.
