# Stage 5: Covenants — liquidity-manager-farmer

## Stage verdict

Not functional for trust boundary (self-service collateral/lien — source-verified); filing mechanic wired

## Scope

`file_lender_package`, `pledge_collateral`, `release_lien`, `get_lender_status`: documents, borrowing base, headroom, lien sale guards, review windows, remedies and rollover.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `file_lender_package`, `record_credit_denial`, `pledge_collateral`, `release_lien` (finance-credit, M/A/E); `get_lender_status` `*` read | source-verified |
| Provider schema / fallback / aliases | Handlers read `documents[]`, `collateralId`, `collateralValueCents`, `loanId`; aliases via `normalizeToolArgKeys` | source-verified |
| Dispatcher validation | Phase/domain gates, `VALIDATION_ERROR` on unknown documents/ids; no covenant-consent check in current handlers | source-verified |
| Handler | `finance-credit.ts#pledge_collateral#release_lien#file_lender_package` → `recordCollateralPledge`, `recordLienRelease` and marker writes | source-verified |
| Engine mutation | `pledgedCollateralHeadroomCents` inflates borrowing base from `collateral_value:*`; `lienSaleGuard` blocks guarded sales; `recordLienRelease` clears the guard marker | source-verified |
| Scheduler / Night caller | `covenantsNight` calls `checkLenderCovenants`/`covenantRemedy` and `rolloverOperatingLine` on the Night review day | source-verified |
| Persisted state / invariants | Pledge/release markers and funds keys live in `programsState` and are bounded by the invariant hub | source-verified |
| Observation / alert | `get_lender_status` reports package status, borrowing base, covenants and deadlines; sale tools surface `SALE_REQUIRES_LIEN_RELEASE` | source-verified |
| Ledger / NAV / scoring | No direct posting on pledge/release; inflated headroom changes later cash draws (C-34-1); lien change changes sale proceeds | source-verified |

## Positive path

Filing recognized documents sets `LENDER_FILED_DOC_PREFIX` markers, activates covenant checking at the review window, and pledging a real asset derives headroom from its verified value.

## Negative / guard path

A caller-supplied `collateralValueCents` currently overrides the derived value; `release_lien` currently succeeds with no consent; `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` only while a pledge marker remains.

## Exact source citations

- src/farmbench/tools/registry/finance-credit.ts#pledge_collateral#release_lien#file_lender_package
- src/farmbench/engine/credit.ts#pledgedCollateralHeadroomCents
- src/farmbench/engine/lender.ts#lienSaleGuard#checkLenderCovenants#covenantRemedy
- src/farmbench/engine/finance/lending-night.ts#covenantsNight

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **C-34-1 (Critical)** — Caller-supplied collateral value mints borrowing capacity.
- **H-34-2 (High)** — Self-service lien release bypasses sale guard.
