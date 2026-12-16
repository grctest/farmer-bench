# Stage 7 - Profit and repeatability

Verdict: **Technically supported**; **economic result not established**.

Goal: reconcile seed, mow/rake/bale, storage, tests, spoilage, feed use and sale proceeds; repeat a cutting cycle; test rain damage, blocked baling, depleted lots and year-boundary storage.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Costs | seed/input, work-order fuel/wear, storage, test fee (`FORAGE_TEST_COST_CENTS` 4,500) | source-verified |
| Spoilage | Night consumption with no ledger loss (F23-A) understates cost/NAV |
| Feed use | inventory draw for the home herd, valued at nominal feed value |
| Sale | `sell_forage` cash once |
| Repeat cuts | `forageFieldCutThisYear`, multi-cut windows | source-verified |
| Year boundary | forage state persists with lots and storage in the extended seam; invariant `assertForageState` bounds records | source-verified |
| Rain/blocked | windrow quality drops on rain, blocked bale notices | source-verified |
| Economics | seeded weather + provisional prices; no fixed-seed run | not established |

## Gate Results

- Exposed/reachable/executed/effective/observable/settled: pass with the F23-A caveat.
- Repeatable: pass structurally.
- Economical: **not established**.

No findings at this stage beyond F23-A.
