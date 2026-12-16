# Stage 7 - Profit and repeatability

Verdict: **Technically supported**; **economic result not established**.

Goal: reconcile seed, spray, storage capital, spoilage, freight and sale proceeds; test long storage, grade downgrade, sale before/after curing and a second lot/cycle through day 365.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Costs | seed/inputs, spray, work-order fuel/wear, storage capital (`build_root_storage`), protection (if paid) | source-verified |
| Spoilage | `advanceStoredCropQuality` shrink on the single Night path | source-verified |
| Sale | root lot priced at engine grade quote | source-verified |
| Long storage | rot share accrues from warm/wet days past the catalog window; clamp condition multiplies | source-verified |
| Grade downgrade | potato US No.1/No.2/sample by cure/early lifting; sugar-beet bands | source-verified |
| Second cycle | rotation penalty (3-year interval) but planting accepted; second lot stores independently | source-verified structurally |
| NAV | stored roots are inventory, root structure is a structure asset, both bases | source-verified |
| Economics | provisional price/yield bands; no fixed-seed run | not established |

## Gate Results

- Exposed/reachable/executed/effective/observable/settled: pass with the F24-01 caveat.
- Repeatable: pass structurally.
- Economical: **not established**.

No findings at this stage beyond F24-01.
