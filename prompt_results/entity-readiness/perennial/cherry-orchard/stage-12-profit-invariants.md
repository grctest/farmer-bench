# Stage 12 - Profit, invariants and repeatability

Verdict: **Partially functional**. The block is technically durable multi-year state, but it is not economically viable inside the 365-day run: cherry has the longest bearing horizon and cannot bear in year one. The structural gaps are L-05 and the CH-06 bucket mismatch (M-05). No profitability claim is made from one seed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Establishment, care, status, removal; harvest/sale schema-gapped (H-01). |
| Reachable | pass | Establish -> prune/thin -> NAV -> remove reachable; harvest age-gated. |
| Executed | pass | Paid actions post once (`perennial-blocks.ts:468-480`, `:625-632`, `:1423-1442`). |
| Effective | pass | NAV up at establishment, down by worn resale on removal (`scoring.ts:824-830`; `perennial-blocks.ts:1386`); bucket mismatch M-05. |
| Observable | pass | Status/view/alerts/payback (`registry/perennial-blocks.ts:536-595`; `perennial-blocks.ts:1528-1603`; `observe-alerts.ts:1033-1063`). |
| Settled | pass | One posting per action; none on rejection. |
| Repeatable | pass (source) | Year indices, history, prune season and field guards persist (`:419-424`, `:1418-1421`). |

## Fixed-seed year reconciliation (source-derived, seed 42, 365-day horizon)

Assumptions: 1 acre, `open_center` (factor 1), standard opening, cherry profile (`perennial-blocks.ts:163-178`).

| Item | Cents | Basis |
|---|---|---|
| Establishment | -2,000,000 | `acres * 2,000,000 * 1` (`:173`, `:280-293`) |
| Dormant prune (once) | -26,000 | `:174`, `:537-540` |
| Fruit thin (once) | -28,000 | `:175`, `:589-592` |
| In-run harvest revenue | 0 | bearing age 5 vs horizon 1 (`:170`, `:111`, `:986-987`) |
| Structure NAV after establishment | +2,000,000 | `:481-488`; `scoring.ts:824-830` |
| Salvage if removed before wear | +2,000,000 | `:1386` |
| Salvage after wear | < establishment | `structure-wear-night.ts:15-53` |

- Net cash in one run: `-2,054,000c` if both care actions are taken, recovered only as structure resale on removal; no cherry revenue.
- First bearing year (yearIndex 4): base `0.25 + 5/(5*1.5) = 0.9167`, noise 0.97-1.00 -> about 0.889-0.917, US No. 1, about 8,900-9,200 lb, about 800,000-825,000c gross at 90c/lb (`:1479-1518`, `:1014-1033`).
- Nominal full-bearing gross `10,000 * 90 = 900,000c/acre/year`; establishment is about 2.2 years of that. Multi-year payback is plausible on paper but is not established here: one seed, no runtime run.

## Invariants

- Block shape/bounds (`invariants-extra.ts:513-529`), structure ids unique (`:197-203`); no block<->structure linkage invariant (L-05).
- `assertStateInvariants` was not run; logic read in source.

## Second-year repeatability

- Age from `establishedYearIndex`, bounded persistent history, wrap-safe prune season, year-scoped harvest/removal guards (`perennial-blocks.ts:367-396`, `:419-424`, `:649-689`, `:1339-1467`). Source-verified.

## Findings

- **M-05** (Medium): CH-06 structures bucket vs worn salvage.
- **L-05** (Low): missing block<->structure invariant.
- Economic result: **not viable within the 365-day horizon**; capital/NAV play.

## Not verified

- A real 365-day run, a second year and any NAV/cash numbers on a seed: **runtime not re-probed**.
