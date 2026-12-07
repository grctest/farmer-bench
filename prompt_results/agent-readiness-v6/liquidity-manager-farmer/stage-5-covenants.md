# Stage 5 — Covenants

`file_lender_package`, `pledge_collateral`, `release_lien` (`M/A/E`),
`get_lender_status` (`*`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `file_lender_package` `src/farmbench/tools/registry/finance-credit.ts:576`; collateral/lien actions in `financeCreditToolEntries` |
| Reachable | Pass | source-verified | documents / owned collateral required |
| Executed | Pass | source-verified | `recordCollateralPledge`, `recordLienRelease` `src/farmbench/engine/lender.ts` |
| Effective | Pass | source-verified | `borrowingBaseCents` `lender.ts:338`; `eligibleCollateralCents` `:313`; `checkLenderCovenants` `:972`; `covenantRemedy` `:540` |
| Observable | Pass | source-verified | `get_lender_status` `src/farmbench/tools/registry/finance.ts:1261-` |
| Settled/durable | Pass | source-verified | `LENDER_COVENANTS` `lender.ts:76`, `COVENANT_THRESHOLDS` `:90`; `lienSaleGuard` `:815` |
| Repeatable | Pass | source-verified | review windows `lenderReviewWindowOpen` |

## Trace

- Tool/schema: `get_lender_status` has **no hand-written schema** (only
  `invoke`, `finance.ts:1266`); its shape comes from generated fallbacks.
- Handler: `get_lender_status` computes recorded and hypothetical bases
  (`finance.ts:1283-1348`) and returns `recorded`/`hypothetical` blocks.
- What-if shape: uses `receivablesCents`, `inventoryCents`, `haircutPct`,
  `debtCents`, `ebitdaCents`, `maxRatio`, `filedDocuments`, `tierCapCents`,
  `rating`, `guaranteePct`, `guaranteedAmountCents`, `baseRateBps`
  (`finance.ts:1304-1337`) — a different vocabulary and semantics from
  `get_credit_status` (M1).
- Silent ignore: when `whatIf` is false there is no `ignoredArgs` echo; the same
  keys are silently dropped (L1).
- Night: `covenantsNight` `src/farmbench/engine/finance/lending-night.ts`.
- Ledger/NAV: collateral and liens affect borrowing base, not NAV directly;
  lien guard protects disposals.
- Source symbols: `src/farmbench/engine/lender.ts#checkLenderCovenants`,
  `src/farmbench/engine/lender.ts#lienSaleGuard`.

Stage verdict: **fully functional** for recorded covenant status; what-if
parity is M1/L1.
