# Stage 4 — Lien gate

**Verdict:** Functionally supported. With the export asset pledged, both the canonical tool and the alias call one `lienSaleGuard`-based gate and return the release enabling tool; one localized notice-id gap remains (M104-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Shared lien block | `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock:75-88` checks `lienSaleGuard` on `'power_export'` + each energy-site id | source-verified | pass |
| Canonical tool gate | `diversification.ts:259-271` returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'release_lien'` | source-verified | pass |
| Alias tool gate | `diversification.ts:323-330` same block, `aliasOf:'sell_power_export'` | source-verified | pass |
| Guard authority | `src/farmbench/engine/lender.ts#lienSaleGuard:663-671`, `#pledgedSaleAllowed:681-693` | source-verified | pass |
| Pledge/release state | `lender.ts#isCollateralPledged:495`, `#hasLienRelease:635`, `#recordLienRelease:622-632` | source-verified | pass |
| Notice ids | `finance-credit.ts:741,828` use `applications.length` | source-verified | **M104-03** |

## Complete trace

- **Exposed:** both tool names registered; descriptions state they share one settlement engine and code.
- **Reachable:** gate runs before settlement; pledge/release state in `programsState.applications`.
- **Executed:** blocked settlement returns unchanged state, specific code `SALE_REQUIRES_LIEN_RELEASE`, reason and `enablingTool:'release_lien'`.
- **Effective:** no cash posts while pledged; caller cannot forge a release through export args.
- **Observable/recoverable:** enabling tool names the release path; refusal is non-destructive; notice ids can collide on same-day release+re-pledge (M104-03).
- **Settled/durable:** state unchanged on block; applications persist.
- **Repeatable/economical:** a second settlement attempt stays blocked until release; no double post.
- **Finding link:** M104-03.

## Renewal (current source)

Renewed 2026-11-30: M104-03 resolved — pledge/lien notice ids use monotonic `sequence`. Current symbols: `reportGridOutage`, `generatorUsable`, `lienSaleGuard`, `credit_request_seq` notice ids, `settlePowerExport`. Historical stage analysis above is retained.
