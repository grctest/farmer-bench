# Stage 12 - Profit, invariants and repeatability

Verdict: **Partially functional**. Uniquely among the five profiles, strawberry can complete an in-year cycle: establish, prune, harvest, sell and remove. Source arithmetic shows a modest positive first-year margin only when the dormant prune is done; the yield/price are provisional and nothing here is runtime-probed. The structural gaps are M-05 (NAV bucket) and L-05 (no block<->structure invariant).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Establishment, care, status, removal; harvest/sale schema-gapped (H-01). |
| Reachable | pass | In-year harvest after establishment day (`perennial-blocks.ts:986-993`); sale of the lot (`:1135-1258`). |
| Executed | pass | Paid actions post once (`:468-480`, `:625-632`, `:1208-1220`, `:1423-1442`). |
| Effective | pass | Harvest value and provisional haircut (`:1060-1086`); sale at book value (`:1196-1220`); NAV structure (`scoring.ts:824-830`). |
| Observable | pass | Status/view/alerts/payback (`registry/perennial-blocks.ts:536-595`; `perennial-blocks.ts:1528-1603`; `observe-alerts.ts:1033-1063`). |
| Settled | pass | One posting per action; none on rejection. |
| Repeatable | pass (source) | Once-per-year field guard (`:983-985`); same-year removal charge (`:1387-1396`); next-year age 2 still bearing; history persists. |

## Fixed-seed year reconciliation (source-derived, seed 42, 365-day horizon)

Assumptions: 1 acre, `open_center` (factor 1), standard opening, strawberry profile (`perennial-blocks.ts:184-199`), harvest after the establishment day with the prune done.

| Item | Cents | Basis |
|---|---|---|
| Establishment | -600,000 | `acres * 600,000 * 1` (`:194`, `:280-293`) |
| Dormant prune | -12,000 | `:195`, `:537-540` |
| Fruit thin (optional) | -18,000 | `:196`, `:589-592`; no yield benefit at target (M-03) |
| Harvest, pruned | ~+684,600 .. ~+705,800 | factor 0.889..0.917, US No. 1, 12,448..12,833 lb x 110c x 50% haircut (`:1479-1518`, `:1014-1033`, `:1060-1069`) |
| Harvest, unpruned | ~+494,700 .. ~+509,900 | factor 0.756..0.779, US No. 2 (x0.85 price), 10,581..10,908 lb |
| First-year margin, pruned, no thin | ~+72,600 .. ~+93,800 | harvest - 612,000 |
| First-year margin, pruned + thin | ~+54,600 .. ~+75,800 | harvest - 630,000 |
| First-year margin, unpruned | ~-105,300 .. ~-90,100 | harvest - 600,000 |

- The prune is economically decisive: the x0.85 unpruned factor both lowers quantity and drops the grade to US No. 2.
- If the block is removed after the same-year harvest, salvage is zero by the same-year removal charge (`:1387-1396`); the structure value only returns if removed before harvest or in a later year at worn resale (`:1386`).
- Keeping the block into year 2: age 2 gives base 1.583 clamped to 1.2, biennial needs two real scores so it is not applied yet, and the lot can again be haircut and sold (`:1479-1518`, `:1501-1509`).
- All of this is a **provisional plan estimate**: the 50% haircut comes from the source register tolerance (`source-register.ts:1423-1442`) and no variety trial exists. One seed cannot establish profitability.

## Invariants

- Block shape/bounds (`invariants-extra.ts:513-529`), structure ids unique (`:197-203`); no block<->structure linkage invariant (L-05).
- `assertStateInvariants` was not run; logic read in source.

## Findings

- **M-05** (Medium): structures bucket vs worn salvage.
- **L-05** (Low): missing block<->structure invariant.
- Economic result: **in-year viable on provisional source arithmetic** (positive margin only with the prune), not established or runtime-probed.

## Not verified

- Any real 365-day run, the actual harvest day/noise, the realised grade and the sale proceeds: **runtime not re-probed**.
