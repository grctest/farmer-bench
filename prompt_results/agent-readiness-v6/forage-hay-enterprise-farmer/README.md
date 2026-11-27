# Forage and hay enterprise farmer — agent readiness v6

One overall verdict: **Partially functional**.

Mow/rake/bale work orders, Night curing/spoilage, delayed lab tests, head-day budgets, provenance plus ordinary hay lots, and `sell_forage` all reach live engine state and cash. The eligible forage set is narrow and not published by `manage_forage action=status`, creating discovery friction. No runtime success is claimed.

## Technical support

**Partially functional.** `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` registers one `manage_forage` tool with `schedule|test|budget|status` actions; `sell_forage` is registered once in `src/farmbench/tools/registry/markets.ts#marketsToolEntries`. `advanceForageNight` has a live Night caller in `src/farmbench/engine/labor-system.ts#runNightDomainPasses`. `FORAGE_CROPS` contains only `alfalfa`; cut-compatible stands include cover/clover/vetch/rye but are not plantable forage ids.

## Economic result

**Not verifiable.** No fixed-seed dispatcher/provider run was executed. Hay lots carry catalog prices adjusted by tested RFV; storage spoilage and baling costs post real cash, but persona profitability is not measured.

## Scope

Standing hay and baled lots sold for feed or fed to a small home herd; weather curing, storage spoilage, lab results, head-day budget. Dairy/beef-for-sale and grain marketing are out of scope. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon.

## Method and evidence labels

Source-first registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants tracing. Labels: **source-verified**, **committed-artifact**, **historical** (leads only). Nothing is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 1, Low 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Establishment | [stage-2-establishment.md](stage-2-establishment.md) | Fully functional |
| 3 Cutting and curing | [stage-3-cutting-and-curing.md](stage-3-cutting-and-curing.md) | Fully functional |
| 4 Baling and storage | [stage-4-baling-and-storage.md](stage-4-baling-and-storage.md) | Fully functional |
| 5 Budget, labs, and use | [stage-5-budget-labs-and-use.md](stage-5-budget-labs-and-use.md) | Fully functional |
| 6 Sale | [stage-6-sale.md](stage-6-sale.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F23-01 (Medium):** `manage_forage action=status` does not publish the narrow `FORAGE_CROPS` ({alfalfa}) set or `FORAGE_STORAGE` bands; an agent learns eligibility only via `UNKNOWN_PRODUCT`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
