# Stage 1 — Orientation

**Question:** does `buildObservation` expose NAV components, book buckets and rankability *before*
decisions?

**Status: PARTIAL.** The observation exposes one NAV number (no basis, no components, no rankability);
the full dual-basis breakdown exists only behind an explicit `get_nav_breakdown` call. The sales view
is rich but capped, and one reachable inventory shape crashes the observation.

## What the design says

- `lat.md/scoring.md` (NAV and outcomes): NAV is the single source of truth, `scoreFarmRun` always
  returns both bases, `computeDetailedNav` breaks the mark into assets and liabilities, and
  `reconcileNavBreakdown`/`assertNavBreakdownReconciles` keep the parts summing to the whole.
- `lat.md/tools.md` (Observations): `buildObservation` projects fields, herds, cash runway, work
  orders, alerts, deadlines, notices and postings into one `Observation`; notices are capped and
  sorted; `MAX_OBSERVED_OPPORTUNITIES` bounds opportunities.
- `lat.md/scoring.md` (Rankability and validity gates): only clean `completed`/`bankrupt` outcomes
  rank; `MIN_RANKED_ATTEMPTS` is 5.

## What the code does

- `src/farmbench/engine/observe.ts#buildObservation` publishes
  `finance: { cashCents, debtCents, operatingLineCents, navCents }`. `navCents` comes from
  `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')`, i.e. the *terminal-basis*
  number, but the field carries **no basis label** and no bucket components. There is no rankability
  field anywhere in `Observation`.
- `src/farmbench/engine/observe.ts#Observation.finance` declares `navCents?: number` with a comment
  calling it an operator-visible snapshot; no `navBasis`, no `holding`/`forced` pair.
- `src/farmbench/tools/registry/observability.ts#getNavBreakdown` is the real orientation tool:
  it returns `holding` and `forced` sections (`navBasisSection`), each with `totalCents`,
  `components` (`navComponents`), `memoOnly` and `reconciliation` (including `basisLabels`), plus
  paged zone/lot/head lines. It is registered in the `observe` domain, phase `*`.
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` surfaces sale opportunities
  well: saleable lots carry grade, grade-discount rate, buyer-standing multiplier, net quote,
  authoritative `spotQuoteCentsPerUnit`, moisture discount preview, mycotoxin risk, dockage,
  traceability, crop-quality outlook and `enablingTool: 'sell_spot'`; `buyerStanding` carries bands,
  multipliers, blacklist cause and enabling tools; `buyerTerms`, `elevator`, `contracts`, `auctions`,
  `assetSales` and `ecosystem` slices follow. The list slices are capped by
  `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_LIMIT` = **4**.

## What works

- Cash, debt and the operating line are visible every round.
- `navCents` follows the same terminal-basis rule as `facade.ts#navSnapshot` and
  `scoring.ts#scoreFarmRun` (forced only once bankrupt).
- A text-only agent can call `get_nav_breakdown` and see both bases, per-bucket values, basis labels
  and reconciliation rows, plus per-zone/lot/head lines.
- Sale opportunities, grade math, buyer standing and enabling tools are surfaced before the sale.

## What is broken or missing for an AI agent

1. **No basis on the one NAV number it sees every round** (`F16`). An agent cannot tell whether
   `finance.navCents` is a holding mark or a forced mark; the basis flips silently at bankruptcy and
   the number drops. The stated design principle is that the basis travels with the number
   (`src/farmbench/engine/facade.ts#RunNavSnapshot` has `navBasis`, the observation does not).
2. **No components or rankability in the observation** (`F16`). NAV buckets require an extra tool
   call, and nothing tells the agent whether its attempt is rankable, excluded, or on which basis.
3. **The observation's NAV is not the attempt's NAV.** `terminalNavCents` calls
   `assessNavAcrossStates(state, state)`, so `scoreFarmRun` takes its `shared` branch and the
   herd-condition component is zero; the attempt score compares terminal against the true opening
   state and includes that component (plus the NPC capacity adjustment). The agent sees a different
   number from the one it is scored on.
4. **Sales slices cap at 4 rows.** The four rows are chosen by id, not value or urgency, so the most
   valuable lot can be hidden even though `get_inventory` can page the rest.
5. **`buildObservation` crashes on a held flower bunch lot** (`F5`, High). `buildSalesObservationSlices`
   calls `markets.ts#spotQuoteForLot(state, lot.id)` with the default `allowOrnamental = false`;
   `spotQuoteForLot` throws a `ToolInputError` when `market-sale-paths.ts#bushelOnlyLotBlock` flags
   an ornamental lot. A harvested flower lot in `state.inventory` is therefore enough to take down
   the whole observation on the next round.

## How to fix

- Add `navBasis` beside `navCents`, and publish `{ holdingNavCents, forcedNavCents }` (the fold is
  already available through `forcedLiquidationBreakdown`).
- Add a compact `rankability` view: `rankable`, `reason` (from
  `rankability.ts#shouldExcludeFromRanking`), `basis`, `minRankedAttempts`, `attempts`.
- Use the opening-state-relative score for the displayed NAV, or label the displayed number as
  "current mark" and publish the scored mark separately.
- In `buildSalesObservationSlices`, skip or specially handle ornamental lots (`allowOrnamental:
  true` or a flower-specific quote), and never let a display slice throw.
- Sort the saleable slice by value or `enablingTool` urgency rather than id, or raise the cap with a
  char budget like `SALES_SLICE_CHAR_BUDGET`.

## Evidence

- source-verified: `observe.ts#buildObservation`, `Observation.finance`, `observe-views.ts#buildSalesObservationSlices`, `observability.ts#getNavBreakdown`, `markets.ts#spotQuoteForLot`, `market-sale-paths.ts#bushelOnlyLotBlock`, `rankability.ts#RANKABLE_OUTCOMES`.
- runtime-probed: seed-1 opening NAV 22,511,000 holding / 17,592,600 forced (probe A).
