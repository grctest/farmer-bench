# Stage 4 - Lien gate

Goal: with the export asset pledged, `lienSaleGuard` blocks settlement on both the canonical tool and the alias, returning the release enabling tool.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | one handler for both names | source-verified |
| Reachable | pass | pledge the export asset through `pledge_collateral` | committed-artifact |
| Executed | pass | `powerExportLienBlock` maps `['power_export', ...energy site ids]` through `lienSaleGuard` against `programsState.applications` | source-verified (`src/farmbench/tools/registry/diversification.ts:82-95`) |
| Effective | pass | block checked before `settlePowerExport`; returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` | source-verified |
| Observable / recoverable | pass | release path named; pledge/release notices use `nextCreditSequence` (resolved M104-01/M104-03) | committed-artifact |
| Settled / durable | pass | a pledged asset cannot settle until a released lien is recorded | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock`; `src/farmbench/engine/lender.ts#lienSaleGuard`.

## Findings

None for the gate itself. The `power_export` collateral-id branch is reported under stage 5 as unconfirmed reachability.
