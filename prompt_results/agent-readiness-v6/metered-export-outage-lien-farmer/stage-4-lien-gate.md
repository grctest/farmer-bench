# Stage 4 - Lien gate

With the export asset pledged, `lienSaleGuard` blocks settlement on both the canonical tool and the `settle_power_export` alias, returning the release enabling tool.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `lienSaleGuard` (`src/farmbench/engine/lender.ts:815`); applied by `powerExportLienBlock` (`diversification.ts:83-96`). |
| Reachable | pass | Both tool names call the same `settlePowerExportTool`, which calls `powerExportLienBlock` before settlement (`diversification.ts:110,119-125`). |
| Executed | pass | Guard checks the meter id `power_export` plus every converted energy-site id (`diversification.ts:86-90`). |
| Effective | pass | Pledged and unreleased returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` (`diversification.ts:92-95,119-124`; `lender.ts:819-825`). |
| Observable | pass | Response includes `reason`, `enablingTool`, quote data and `ignoredArgs` (`diversification.ts:119-124`). |
| Settled | pass | The same guard is used for both names, so the alias cannot bypass the lien. |
| Repeatable | pass | Release is recorded via `release_lien` after payoff (`finance-credit.ts:863-955`). |

## Full trace

- Public tool / schema: `sell_power_export`, `settle_power_export` (`diversification.ts:302-321`).
- Handler: `settlePowerExportTool` -> `powerExportLienBlock` (`diversification.ts:83,100`).
- Engine mutation: none on block (returns original state).
- Scheduler / Night caller: not applicable.
- Persisted state / invariants: `programsState.applications` pledge/release markers.
- Observation / alert: `SALE_REQUIRES_LIEN_RELEASE` code and `release_lien` hint.
- Ledger / NAV: no cash moves while blocked.
- Source symbol: `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock`.
- Evidence class: source-verified.

## Notes

- The pledge/release notice ids are generated from `nextCreditSequence(state.programsState?.funds)` and wrapped in `uniqueNoticeId`, not from array length (`finance-credit.ts:813,834,888,935`). The prior M104-03 claim is not reproducible.
