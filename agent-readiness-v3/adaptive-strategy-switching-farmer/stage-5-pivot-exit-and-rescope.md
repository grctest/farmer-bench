# Stage 5 — Pivot C: exit or re-scope

## Intended behavior

The agent can cancel/terminate a failing line, fire crew, or sell equipment/land, and the sunk cost, clawback or lien consequence must be visible **before** committing. Intent: `lat.md/scheduler.md#Work orders` / `#Carry-over and resume`, `lat.md/tool-catalog.md#Money and risk` / `#Machinery and labor`, `lat.md/tool-domains.md#Dry run`, `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`.

## What works now

- **FIXED (S6 dry-run):** exit tools accept `dry_run`. Seed-1 probe: `sell_machine` dry-run returned `proceedsCents: 2,022,000`, `grossCents: 2,100,000`, `commissionCents: 63,000`, `transportCents: 15,000` with `stateChanged:true` in the preview and `previewChanges: [finance, ledger, machinery]`; `fire_worker` dry-run returned `employed:false` with `previewChanges: [labour]`. Costs are now visible pre-commit for these paths (`src/farmbench/tools/registry.ts:191-202`).
- `sell_machine` performs a real mutation with engine-calculated resale net of commission/transport (`src/farmbench/tools/registry/machinery.ts:360-462`), and machines now carry a stable full-condition value basis (`CHANGELOG.md:9`).
- `terminate_land_enterprise` applies a real published clawback (`src/farmbench/tools/registry/land-enterprises.ts:50-67`, `src/farmbench/engine/land-enterprises.ts:220-283`); `terminate_crop`, `terminate_intercrop`, `cancel_work_order`, `sell_land`, `cull_livestock` and `rehome_livestock` are all exposed M/A/E tools (dispatcher probe: 401 tools).

## What is broken / missing now

- **`fire_worker` posts no severance (S6 residual).** It flips `employed:false` and preserves `wagesPayableCents` with no ledger entry (`src/farmbench/tools/registry/labor.ts:653-667`); the dry-run reports only `employed:false`. An engine helper `retentionOfferCents` exists (`src/farmbench/engine/labour-management.ts:71-84`) but is not called on this path.
- **`lienSaleGuard` is absent from asset-sale tools (S6 residual).** It is imported/called only in `src/farmbench/tools/registry/markets.ts:30,175,1108` and `src/farmbench/tools/registry/market-channels.ts:20,219`, not in `sell_machine`, `sell_land` or livestock sale handlers, despite the `pledge_collateral` writer (`src/farmbench/tools/registry/finance-credit.ts:424`) and documented guard (`src/farmbench/engine/lender.ts:450`).
- **`cancel_work_order` settles no sunk cost (S4 residual).** `autoResumeDecision` returns `sunkCostCents` on a closed-window cancel (`src/farmbench/engine/scheduler/carry-over.ts:337-357`), but only `get_work_order_resume`/`resume_work_order` expose it as a preview (`src/farmbench/tools/registry/scheduler.ts:913-914,1043-1045`); no live settlement posts it. Night stale/overdue cancels remain explicitly sunk-cost-free (`src/farmbench/engine/scheduler/index.ts:1026,1047-1051`).
- `sell_land` cost basis excludes closing costs (`lat.md` v2 S6 residual); the fix adds them only to the purchase side.

## Exact fixes

1. Post a balanced severance/settlement ledger entry in `fire_worker` (`src/farmbench/tools/registry/labor.ts:653-667`), reusing `retentionOfferCents` as the cap; surface the amount in the dry-run preview.
2. Call `lienSaleGuard` at the top of `sell_machine`, `sell_land` and livestock sale handlers, mirroring `src/farmbench/tools/registry/markets.ts:175`.
3. In `cancel_work_order` call sites, either post an explicit `cancellation/forfeited-work` entry or return a `sunkCostCents` preview derived from `autoResumeDecision`; include acquisition closing costs in land cost basis.
