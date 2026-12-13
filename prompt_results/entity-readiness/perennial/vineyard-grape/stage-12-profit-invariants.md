# Stage 12 - Profit, invariants and repeatability

Verdict: **Partially functional**. The block is technically durable multi-year state, but it is not economically viable inside the 365-day run: grape cannot bear in year one. The structural gap is the missing block<->structure invariant (L-05). No profitability claim is made from one seed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Establishment, care, status and removal tools; harvest/sale are exposed but schema-gapped (H-01). |
| Reachable | pass | Establish -> prune/thin -> NAV -> remove is reachable; harvest is age-gated. |
| Executed | pass | Paid actions mutate state and post once (`perennial-blocks.ts:468-480`, `:625-632`, `:1423-1442`). |
| Effective | pass | NAV rises by establishment value and falls by worn resale on removal (`scoring.ts:824-830`; `perennial-blocks.ts:1386`). |
| Observable | pass | Status/view/alerts/payback disclose horizon economics (`registry/perennial-blocks.ts:536-595`; `perennial-blocks.ts:1528-1603`; `observe-alerts.ts:1033-1063`). |
| Settled | pass | Cash/structure/ledger post once per action; no posting on rejection. |
| Repeatable | pass (source) | Persisted year indices, history, prune season and field guards survive year boundaries (`:419-424`, `:1418-1421`). |

## Fixed-seed year reconciliation (source-derived, seed 42, 365-day horizon)

Assumptions: 1 acre, `open_center` (factor 1), standard opening, grape profile (`perennial-blocks.ts:131-146`).

| Item | Cents | Basis |
|---|---|---|
| Establishment | -2,200,000 | `acres * 2,200,000 * 1` (`:141`, `:280-293`) |
| Dormant prune (once) | -28,000 | `:142`, `:537-540` |
| Fruit thin (once) | -26,000 | `:143`, `:589-592` |
| In-run harvest revenue | 0 | bearing age 3 vs horizon 1 (`:138`, `:111`, `:986-987`) |
| Structure NAV after establishment | +2,200,000 | `:481-488`; `scoring.ts:824-830` |
| Salvage if removed before wear | +2,200,000 | `:1386` |
| Salvage after wear | < establishment | 0.5 condition per 30 days (`structure-wear-night.ts:15-53`) |

- Net cash in one run: `-2,254,000c` if both care actions are taken, recovered only as structure resale on removal; no grape revenue.
- First bearing year (yearIndex 2 for a year-0 establishment): base `0.25 + 3/(3*1.5) = 0.9167`, noise 0.97-1.00 -> about 0.889-0.917, US No. 1, about 7,100-7,300 lb, about 570,000-585,000c gross at 80c/lb (`:1479-1518`, `:1014-1033`).
- Nominal full-bearing gross is `8,000 * 80 = 640,000c/acre/year`; establishment is about 3.4 years of that before annual costs. Multi-year payback is plausible on paper (roughly four bearing years after the pre-bearing spend), but is not established here: one seed, no runtime run.

## Invariants

- Block shape/bounds (`invariants-extra.ts:513-529`), structure ids unique (`:197-203`).
- No invariant ties a live block to exactly one `PERENNIAL-<fieldId>` structure (L-05).
- `assertStateInvariants` was not run (source-only audit); the validation logic was read in source.

## Second-year repeatability

- Age derives from `establishedYearIndex`; history is bounded and persists; the prune season id survives the New Year wrap; harvest/removal guards are year-scoped (`perennial-blocks.ts:367-396`, `:419-424`, `:649-689`, `:1339-1467`). Source-verified.

## Findings

- **L-05** (Low): missing block<->structure invariant.
- Economic result: **not viable within the 365-day horizon**; capital/NAV play.

## Not verified

- A real 365-day run, a second-year run, and any NAV/cash numbers on a seed: **runtime not re-probed**. The reconciliation is source-derived arithmetic.
