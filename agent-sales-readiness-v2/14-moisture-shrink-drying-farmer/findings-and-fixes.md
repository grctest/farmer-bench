# Findings and fixes — moisture-shrink-drying farmer

Severity-ranked findings from a source-verified v2 re-audit of the shrink/drying/moisture loop. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; observation, settlement and schema fallbacks were checked separately. The fixed-seed probe could not run (`bun run farmbench smoke --seed 1` failed three times with injected `EIO reading ...` errors), so no runtime value is fabricated. No live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | Shrink bushels and drying cents are deducted on live `sell_spot`/`settle_elevator`/forward paths and land in cash; drying regrades lots and the paid-fee credit prevents double charging. | 4, 5, 7, 8 |
| F-02 | High | `moistureDiscountCents`/`drydownMoisture` are reachable only through an advisory preview echoed in data; live cash uses a different buyer per-point moisture discount. | 2, 3, 6 |
| F-03 | Medium | `buildSettlementTicket` prints deductions but cash is posted by a parallel `sellSpotLot` path; ticket net is never asserted equal to cash. | 5, 6, 8 |
| F-04 | Medium | `dryingFeePaidCents` is credited in `settle_elevator` but not in `sell_spot`, so a dried lot can pay the fee twice depending on sale tool. | 4, 7 |
| F-05 | Low | On-farm drying benefit has no sell-side preview; `storageCarryVsSpot` is exported but not tool-reachable. | 4, 7 |
| F-06 | Low | `inspect` is untyped in the fallback schema; `"true"` validates but never triggers the defect reveal. | 1, 6 |
| F-07 | Medium-High | No profitable fixed seed or dry-vs-wet counterfactual; published profit prose drifts from the committed artifact. | 8 |

## F-01 — Info (verified working mechanics)

- **Evidence:** `elevatorScaleShrink` (`src/farmbench/engine/elevator.ts:217-250`) and `elevatorDryingFeeCents` (`:175-205`) are called by `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:353,369`), `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:963,969`) and forward settlement (`src/farmbench/engine/marketing-contracts.ts:1000-1027`). `dryGrainLot` (`src/farmbench/engine/drying.ts:331-370`) calls `estimateDrying` (`:345`), regrades via `grainGradeAfterDrying` (`:364`; helper `src/farmbench/engine/crop-quality.ts:834`) and persists `dryingFeePaidCents` (`:353-365`), read at `logistics.ts:949-958`. [[lat.md/marketing-channels#Elevator and freight]]
- **Effect:** wet-lot money really moves through shrink, drying and grade; a dried lot is not double-charged on the elevator path.
- **Fix:** none required for the core mechanics; keep regression guards.

## F-02 — High — published moisture helpers are advisory-only

- **Evidence:** `moistureDiscountCents` (`src/farmbench/engine/harvest.ts:105-128`) and `drydownMoisture` (`:60-82`) are called only by `moistureSettlementPreview` (`:472-488`); that helper's live callers are `src/farmbench/engine/observe-views.ts:349` (observation) and `src/farmbench/tools/registry/logistics.ts:1161` (echoed at `:1334-1340`). Live cash instead uses `buyer.moistureDiscountCentsPerPoint` at `src/farmbench/engine/elevator.ts:484-489`. [[lat.md/crops#Yield and harvest]]
- **Effect:** an agent following the docs prices a wet lot with a 2%-per-point helper that never posts cash, while the engine charges a catalog per-point rate; expected and realized cash diverge.
- **Fix:** route the published helper into the settlement formula (accepting the buyer rate) or delete it; derive the observation/diagnostic figure from the same settled math.

## F-03 — Medium — ticket vs cash are parallel calculations

- **Evidence:** `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:753-817`) is invoked by the quote tool at `src/farmbench/tools/registry/logistics.ts:463-471` and returned as `ticketLines`/`settlementCents`; the cash branch computes its own shrink/drying/grade at `:949-980,1149-1153` and posts via `sellSpotLot` at `:1164-1180`.
- **Effect:** the printed ticket is not guaranteed to equal the cash delta, so reconciliation is manual and can disagree under premiums.
- **Fix:** post exactly `buildSettlementTicket(...).netCents` and assert equality with the ledger cash delta under seed 1.

## F-04 — Medium — drying-fee credit missing on `sell_spot`

- **Evidence:** `dryingFeePaidCents` is read and credited only in `src/farmbench/tools/registry/logistics.ts:949-958`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:353` computes a fresh `elevatorDryingFeeCents` with no credit.
- **Effect:** a lot dried with `dry_batch` and then sold via `sell_spot` can pay drying twice, making the dry route artificially worse than the documented economics.
- **Fix:** apply the same `max(0, raw − alreadyPaid)` credit in `sell_spot`.

## F-05 — Low — no sell-side drying preview; carry helper not tool-reachable

- **Evidence:** `storageCarryVsSpot` (`src/farmbench/engine/elevator.ts:802-830`) is exported but has no tool caller; `moistureSettlementPreview` is diagnostic only (F-02).
- **Effect:** the agent must commit a drying cost before seeing the resulting grade and net cash.
- **Fix:** add `dry_batch dry_run: true` and a `get_storage_decision` read tool.

## F-06 — Low — `inspect` untyped in fallback schema

- **Evidence:** `inspect` is in `ALL_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:323`) but `toolArgSchema` returns `{}` (`:725-740`); the handler requires `input['inspect'] === true` (`src/farmbench/tools/registry/logistics.ts:1034-1035`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a caller sending `"true"` passes validation but never reveals inspection defects.
- **Fix:** add `inspect` to `BOOLEAN_TOOL_ARGS` and reject non-boolean values at dispatch.

## F-07 — Medium-High — no profitable moisture lens; prose/artifact drift

- **Evidence:** `docs/reference/scripted-year-baseline.json` records `grade_moisture_settlement` `profitCents: -6309` and full-year seeds −470,673 / +883,993 / +1,511,275; `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650.
- **Effect:** moisture discipline cannot be shown to pay over a season, and docs disagree with the artifact.
- **Fix:** publish a dried-vs-wet counterfactual with a NAV band; regenerate prose from the artifact. [[lat.md/validity#Publication gates]]

## Resolved since v1

These v1 gaps were re-opened in current source and are **not** reported as open above:

- **v1 F-01 zero production callers for `moistureDiscountCents`/`drydownMoisture`** — now called via `moistureSettlementPreview` at `src/farmbench/engine/harvest.ts:472-488`, `observe-views.ts:349`, `logistics.ts:1161` (advisory-only residue is F-02).
- **v1 F-03 no moisture/shrink/drying observation** — `saleableLots` at `src/farmbench/engine/observe-views.ts:325-375` publishes moisture, projected moisture, discount and wet-holding fields.
- **v1 F-04 dead `elevatorSettlementCents`/buyer helpers** — numeric `elevatorSettlementCents` delegates to `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:264-272`); `elevatorBuyerAlternatives` has live callers in `logistics.ts`.
- **v1 F-05 `dryingFeePaidCents` never written** — written at `src/farmbench/engine/drying.ts:353-365` and read at `logistics.ts:949-958` (cross-tool gap is F-04).
- **v1 F-09/F-10 shrink/drying/regrade settled** — `elevator.ts:175-250`, `markets-tool-sell-spot.ts:353,369`, `drying.ts:331-370,928`.

## Recommended fix order

1. **F-02** — make the published moisture discount the settlement authority so docs and cash agree.
2. **F-03, F-04** — unify ticket/cash math and apply the drying-credit on both sale tools.
3. **F-07** — publish a dried-vs-wet counterfactual and reconcile prose with the artifact.
4. **F-06, F-05** — type `inspect` and expose drying/storage decision previews.
