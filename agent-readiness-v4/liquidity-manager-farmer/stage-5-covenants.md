# Stage 5 — Covenants

Covenant tests, collateral/liens, borrowing base and the day-275/306 review windows must keep the line alive.

## Intended behavior

`lat.md/finance#Lender covenants and collateral` describes `LENDER_PACKAGE_DOCUMENTS`, `checkLenderCovenants`, `borrowingBaseCents`, pledges/liens and review windows.

## What works now (source-verified)

- **LM-1 FIXED:** `file_lender_package` (`src/farmbench/tools/registry/finance-credit.ts:344-379`) uses the engine's `LENDER_PACKAGE_DOCUMENTS` set (`:353`), so a filed package can be complete and the day-275 rollover no longer freezes the line.
- **LM-2 FIXED:** `get_lender_status` reports the true package, borrowing base, covenants and rollover from state (`finance.ts:1048-1103`).
- **LM-4 FIXED:** `borrowOperatingLine` honors pledged headroom (`finance.ts:237-245`); `lienSaleGuard` still blocks sales until `release_lien`.
- `covenantsNight` remains wired into the Night pipeline, and `lenderPackageStatus`/`lenderReviewWindowOpen` are live (`src/farmbench/engine/lender.ts`).

## What is broken or missing now

- The v3 stale `lienSaleGuard` comment may remain, but it is harmless at runtime (source-verified, not a functional blocker).

## Exact fixes

1. (Optional) update the stale comment and cite the pledge writer in `lat.md/finance#Lender covenants and collateral`.

## v3 findings closed here

LM-1, LM-2, LM-4.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
