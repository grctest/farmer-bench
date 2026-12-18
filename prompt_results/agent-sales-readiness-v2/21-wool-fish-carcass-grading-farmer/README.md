# 21 · Wool, fish and carcass grading farmer — sales-readiness audit

Audit of FarmBench's animal-product sales tech tree through one narrow lens:
**lot grades and dressing yields set animal-product value**. The question is
whether the wool, fish and carcass paths are exposed, reachable and functional
through the public tool surface over a 365-day season, with real cash,
receivable, NAV or buyer-standing effects.

- **Codebase:** `/workspace/farmer-bench`
- **Rules/docs read:** every non-test `lat.md` page plus `README.md` (only these)
- **Seed for probes:** `1` (fixed); every probe below creates one run with
  `createRun({ seed: '1' })` and drives the real dispatcher (`createSession` /
  `invokeTool`) or calls a published engine helper directly.
- **Method:** static live-caller tracing first; targeted seed-1 probes only where
  a claim needed runtime evidence. No test suite was run.

## Verdict

**Conditionally real.** Animal-product value does reach cash: a wool clip sells
for 4,638 cents net, 100 lb of grade-C fish sells for 42,500 cents, and a
processor delivery books and settles a 150-cent receivable. But the value is
mispriced at several seams (auction unit bug, un-dressed carcass mint, stale lot
husks dragging later grades), and the agent-facing surface is broken for the
core outlets (the whole sales observation is pruned by its own character budget,
animal-product lots quote at 0/1 cent, and three sale tools do not advertise
their required quantity argument). A 365-day animal-product strategy is not
dependable until the high-severity findings below are fixed.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Sales slice never reaches the agent; pond/wool grades do; no carcass grade or dressing yield pre-sale |
| 2 | Product existence | [02-product-existence.md](02-product-existence.md) | Wool and carcass products are catalogued; `fish` is not a catalog product |
| 3 | Wool price | [03-wool-price.md](03-wool-price.md) | `WOOL_CENTS_PER_LB` is only a cap; the catalog settles; `WOOL_KG_PER_HEAD` is dead |
| 4 | Fish grade | [04-fish-grade.md](04-fish-grade.md) | `fishGrade` is live and prices A/B/C at 550/500/425 c/lb through `sell_fish` |
| 5 | Grade multipliers | [05-grade-multipliers.md](05-grade-multipliers.md) | `GRADE_MULTIPLIERS` is read; not by fish; auction ignores grade for non-sheep |
| 6 | Processor acceptance | [06-processor-acceptance.md](06-processor-acceptance.md) | Rejection refuses the sale; weight dockage never prices an accepted load; helper branches are unreachable from live callers |
| 7 | Dressing yield | [07-dressing-yield.md](07-dressing-yield.md) | Three dressing authorities (none / 0.74 / 0.62–0.74–0.72), all inline magic numbers |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash settles; no committed 365-day animal-enterprise evidence artifact |

Full severity-ranked list with file/symbol-level fixes:
[findings-and-fixes.md](findings-and-fixes.md).

## Finding count

| Severity | Count | Ids |
|----------|-------|-----|
| High | 6 | F-01, F-02, F-03, F-04, F-05, F-06 |
| Medium | 9 | F-07 … F-15 |
| Low | 5 | F-16 … F-20 |

## The three named suspects (prompt §4)

| Suspect | Result |
|---------|--------|
| `animal-enterprises.ts#WOOL_CENTS_PER_LB` | **Live but capped.** Two shear callers use it to set the wool lot's book value; settlement uses the catalog's 113 c/lb, so the constant can lower cash but never raise it (F-13). |
| `animal-enterprises.ts#fishGrade` | **Live.** Called by `harvestFishPond` (stamps the lot), `observe.ts` and `observe-alerts.ts`; `FISH_GRADE_MULTIPLIER` prices the grade at `sell_fish` (550/500/425 c/lb) (F-17 doc mismatch only). |
| `market-sale-paths.ts#gradeMultiplier` / `#GRADE_MULTIPLIERS` | **Live.** `GRADE_MULTIPLIERS` is read inside `gradeMultiplier`; consumers include wool clip book value, broiler/swine/sheep/beef processor grades, sheep auction, calf quote and honey grade validation. Fish deliberately uses its own table. |
| `livestock-processing.ts#processorDeliveryAcceptance` | **Live at two outlets, and rejection refuses cash.** Both callers return `DELIVERY_REJECTED` before any head or cash moves. |
