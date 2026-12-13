# Stage 12 - Profit, invariants and repeatability

Verdict: **Partially functional**. The block is technically supported as durable multi-year state, but it is not economically viable inside the 365-day run: apple cannot bear in year one. The one structural gap is the missing block<->structure invariant (L-05). No profitability claim is made from one seed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Establishment, care, status and removal tools; harvest/sale are exposed but schema-gapped (H-01). |
| Reachable | pass | Establish -> prune/thin -> NAV -> remove is reachable in one run; harvest is age-gated. |
| Executed | pass | Paid actions mutate block state and post once (`perennial-blocks.ts:468-480`, `:625-632`, `:1423-1442`). |
| Effective | pass | NAV rises by the establishment value and falls by the worn resale on removal (`scoring.ts:824-830`; `perennial-blocks.ts:1386`). |
| Observable | pass | Status, block view, alerts and payback alert disclose the horizon economics (`registry/perennial-blocks.ts:536-595`; `perennial-blocks.ts:1528-1603`; `observe-alerts.ts:1033-1063`). |
| Settled | pass | Cash/structure/ledger post once per action; no duplicate posting on rejection. |
| Repeatable | pass (source) | Persisted `establishedYearIndex`, `yieldHistory`, `lastPruneSeasonStartYear`, `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex` survive year boundaries; removal blocks same-year replant (`:419-424`, `:1418-1421`). |

## Fixed-seed year reconciliation (source-derived, seed 42, 365-day horizon)

Assumptions: 1 acre, `open_center` (cost/yield factor 1), standard opening, apple profile (`perennial-blocks.ts:115-130`).

| Item | Cents | Basis |
|---|---|---|
| Establishment | -1,800,000 | `acres * 1,800,000 * 1` (`:125`, `:280-293`) |
| Dormant prune (once) | -24,000 | `:126`, `:537-540` |
| Fruit thin (once) | -32,000 | `:127`, `:589-592` |
| In-run harvest revenue | 0 | bearing age 4 vs horizon 1 (`:122`, `:111`, `:986-987`) |
| Structure NAV after establishment | +1,800,000 | `:481-488`; `scoring.ts:824-830` |
| Structure salvage if removed immediately | +1,800,000 | `:1386` (no wear before the first 30-day Night) |
| Structure salvage after wear | < establishment | 0.5 condition per 30 days (`structure-wear-night.ts:15-53`) |

- Net cash in one run: `-1,856,000c` if both care actions are taken, recovered only as structure resale on removal; there is no apple revenue.
- First bearing year (yearIndex 3 for a year-0 establishment): base factor `0.25 + 4/(4*1.5) = 0.9167`, noise 0.97-1.00 -> about 0.889-0.917, grade US No. 1, about 17,800-18,300 lb, about 800,000-825,000c gross at 45c/lb (`:1479-1518`, `:1014-1033`).
- At full bearing the profile's nominal gross is `20,000 * 45 = 900,000c/acre/year`, i.e. two years of gross to repay establishment before annual costs. Multi-year payback is plausible on paper but is not established by this audit; one seed and no runtime run cannot prove entity profitability.

## Invariants

- Block shape: published crop id, training system, establishment day 1..365, load 0..100, history <= 4 with scores 0..1 (`invariants-extra.ts:513-529`). Source-verified.
- Structure ids unique (`invariants-extra.ts:197-203`).
- No invariant asserts a live block has exactly one matching `PERENNIAL-<fieldId>` structure, or that a PERENNIAL structure has a live block (L-05).
- `assertStateInvariants` is not run here (source-only audit; no test suite). The validation logic above is read from source.

## Second-year repeatability

- Age advances from `establishedYearIndex`; history persists and is bounded; the prune season id survives the New Year wrap; the field harvest/removal guards are year-scoped, so a second cycle after removal is possible in the following year. Source-verified at `perennial-blocks.ts:367-396`, `:419-424`, `:649-689`, `:1339-1467`.
- No buried state resets on year rollover was found in the block code itself.

## Findings

- **L-05** (Low): missing block<->structure invariant.
- Economic result: **not viable within the 365-day horizon**; the block is a capital/NAV play.

## Not verified

- A real 365-day run, a second-year run, and any NAV/cash numbers on a seed: **runtime not re-probed**. The reconciliation above is source-derived arithmetic, not a runtime result.
