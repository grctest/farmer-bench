# Findings and fixes — grain-grade-haircut farmer

Severity-ranked findings from a source-verified v2 re-audit of the grade-haircut loop. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; registration, observation, ticket-vs-cash paths and the committed artifact were checked separately. The fixed-seed probe could not run (`bun run farmbench smoke --seed 1` failed three times with injected `EIO reading ...` errors), so no runtime value is fabricated. No live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | The suspected dead seam is disproven: one canonical grade table drives `qualityAdjustedPriceCents`/`settledLotPriceCents`, which settle cash through `sell_spot` and are observable pre-sale. | 1, 3, 5, 8 |
| F-02 | Info (works) | Harvest grade, stored aging and `dry_batch` regrade are real state mutations readable via observation and `get_inventory`. | 2, 7 |
| F-03 | Medium | `buildSettlementTicket` prints a real grade-discount line but is a quoted projection; cash is posted by a parallel `sellSpotLot` math path. | 5, 8 |
| F-04 | Medium | `gradeDiscountFromPriceCents` is live but diagnostic: its value is echoed as `canonicalGradeHaircutCents`, while the ticket line uses a different derived figure. | 3, 6 |
| F-05 | Medium | `selectElevatorBuyer` and `gradeDiscountTableCents` are published helpers with no production caller. | 1, 6 |
| F-06 | Low | `get_market_offers` shows the raw market quote, not the reputation/grade-adjusted payable quote that `sell_spot` settles at. | 1, 4 |
| F-07 | Medium-High | No profitable fixed seed or grade-aware NAV counterfactual; published profit prose drifts from the committed artifact. | 8 |
| F-08 | Info | Runtime seed-1 probe unreproducible (EIO / 9p); no runtime value is claimed. | all |

## F-01 — Info (verified working mechanics)

- **Evidence:** `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) → `gradeDiscountRate` (`:43-45`) → `qualityAdjustedPriceCents` (`:61-69`) → `settledLotPriceCents` (`:109-194`), which has live callers at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:398`, `logistics.ts:1064`, `market-channels.ts:573` and `markets-specialty.ts:1021`. `sell_spot` posts cash via `sellSpotLot` and updates standing (`markets-tool-sell-spot.ts:468-493`). Observation publishes grade, discount rate and payable quote (`src/farmbench/engine/observe-views.ts:325-375`). [[lat.md/enterprise-economics#Chains and sale paths]]
- **Effect:** a grade haircut is not cosmetic: it changes the executed price, the ledger and buyer reputation, and the agent can see the rate before committing.
- **Fix:** none required for the core chain; add regression guards for F-03/F-04.

## F-02 — Info (verified working mechanics)

- **Evidence:** harvest writes grade at `src/farmbench/engine/crop-completion.ts:1115-1127`; `grainGradeAfterDrying` (`src/farmbench/engine/crop-quality.ts:834`) is called from `src/farmbench/engine/drying.ts:364,928` and `src/farmbench/tools/registry/storage.ts:448,597`; stored aging runs through `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:35`). `readGrainLotQuality` feeds `saleableLots` (`observe-views.ts:326,341`).
- **Effect:** improving a lot's grade is a real mutation that changes its quoted haircut.
- **Fix:** none required; add a preview so the agent can price the improvement before paying.

## F-03 — Medium — ticket is a quoted projection, not the posting authority

- **Evidence:** `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:753-817`) is called by the quote tool at `src/farmbench/tools/registry/logistics.ts:463-471` and returned as `ticketLines`/`settlementCents` data (`:484-485`). The cash-posting branch computes its own grade haircut (`logistics.ts:1149-1153`) and calls `sellSpotLot` at `:1164-1180`.
- **Effect:** the ticket an agent reconciles against can differ from cash when premiums or dockages apply.
- **Fix:** have the cash path build the same ticket with the canonical haircut and post at `netCents`; assert ticket net equals cash delta in a seed-1 test. [[lat.md/marketing-channels#Elevator and freight]]

## F-04 — Medium — competing helper is live but diagnostic

- **Evidence:** `gradeDiscountFromPriceCents` (`src/farmbench/engine/market-sale-paths.ts:48-54`) is called at `src/farmbench/tools/registry/logistics.ts:1144` and echoed as `canonicalGradeHaircutCents` at `:1319`; the ticket's `grade_discount` line comes from a separate `gradeHaircutCents` (`:1153`).
- **Effect:** two haircut figures appear in one response; an agent cannot tell which one settles.
- **Fix:** use the helper's value as the single ticket line (or delete the echo) and add a numeric-agreement test across plain, malting and certified lots.

## F-05 — Medium — two published helpers have no live caller

- **Evidence:** `selectElevatorBuyer` is re-exported only by `src/farmbench/public/engine-markets.ts:40`; `gradeDiscountTableCents` (`src/farmbench/engine/elevator.ts:287-293`) has no caller in `src/`. The live buyer-ranking helper is `elevatorBuyerAlternatives` (`elevator.ts:465+`) called from `logistics.ts`.
- **Effect:** documented alternative-buyer/table helpers are not reachable through production or tools.
- **Fix:** wire them into the elevator quote tool or remove them from the public surface; default unknown grades through `gradeDiscountRate` instead of `?? 0`.

## F-06 — Low — raw quote in `get_market_offers`

- **Evidence:** `src/farmbench/tools/registry/observe.ts:1324-1360` returns `spotPriceCents = marketPrice(...)` with no grade or reputation adjustment, while `saleableLots` (`observe-views.ts:341-350`) exposes `netQuoteCentsPerUnit` with `buyerStandingMultiplier`.
- **Effect:** the agent sees two different prices for one crop and may commit at the wrong expectation.
- **Fix:** add grade and reputation fields to `get_market_offers` or label it explicitly as a raw reference quote.

## F-07 — Medium-High — no profitable grade lens; prose/artifact drift

- **Evidence:** `docs/reference/scripted-year-baseline.json` records `grade_moisture_settlement` `profitCents: -6309` and full-year seeds −470,673 / +883,993 / +1,511,275; `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650. No grade-weighted driver or counterfactual band exists.
- **Effect:** grade discipline cannot be shown to pay over a season; docs disagree with the committed artifact.
- **Fix:** publish a grade-vs-feed NAV counterfactual with a cash-delta assertion; regenerate prose from the artifact. [[lat.md/validity#Publication gates]]

## F-08 — Info — runtime probe unreproducible

- **Evidence:** `node_modules/.bin/bun run farmbench smoke --seed 1` failed three times with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/report.ts"`, `.../smoke.ts`, `Module not found .../cli.ts` and a shell-level `Input/output error`. No live provider used.
- **Effect:** no runtime value is claimed; all findings are source- or artifact-verified.
- **Fix:** re-run on a stable filesystem and append verbatim values.

## Resolved since v1

These v1 gaps were re-opened in current source and are **not** reported as open above:

- **v1 F-01 dead haircut seam** — `settledLotPriceCents` at `src/farmbench/engine/market-sale-paths.ts:109-194` is called by `markets-tool-sell-spot.ts:398`, `logistics.ts:1064`, `market-channels.ts:573`, `markets-specialty.ts:1021`.
- **v1 F-02 no grade/bid/discount observation** — `saleableLots` at `src/farmbench/engine/observe-views.ts:325-375` publishes grade, discount rate and `enablingTool: 'sell_spot'`.
- **v1 F-03 ticket receives `gradeDiscountCents: 0`** — `logistics.ts:463-471` now passes `chosen.discountCents`; the residual split is F-03 above.
- **v1 F-04 competing helper advisory-only/dead** — live caller at `logistics.ts:1144` (residual diagnostic-only nature is F-04 above).
- **v1 F-05 two `gradeDiscountCents` exports disagree** — both aliases resolve to the canonical table (`market-sale-paths.ts:57`; `elevator.ts:282-295`).
- **v1 F-06 `GRADE_MULTIPLIERS` disagrees** — derived from `GRADE_DISCOUNTS` at `market-sale-paths.ts:209-217`.
- **v1 F-09 caller-price rejection** — `INVALID_SALE / CALLER_PRICING_IGNORED` at `markets-tool-sell-spot.ts:132-143`.
- **v1 F-10 regrade is real** — `drying.ts:331-370,928` and `storage.ts:448,597`.

## Recommended fix order

1. **F-03, F-04** — unify ticket, diagnostic haircut and cash posting on one `buildSettlementTicket` call.
2. **F-07** — publish a grade-vs-feed counterfactual and reconcile docs with the artifact.
3. **F-05** — wire or remove the two dead published helpers.
4. **F-06** — align `get_market_offers` with the payable quote.
5. **F-08** — re-run a fixed-seed probe when the mount permits.
