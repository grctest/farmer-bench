# Audit — wool-fish-carcass-grading farmer

**Lens.** lot grades and dressing yields set animal-product value; which products and grading paths actually exist

**Verdict.** PARTIAL — wool/carcass grade and fish grade now reach cash, but dressing yield is a fixed literal, fish is off-catalog/projection-blind, and the published lens counterfactual is a synthetic wool lot rather than a real grading season.

## Scope

Autonomous single-agent audit of whether this narrow sales/valuation mechanic is exposed, reachable and functionally settled through the public tool surface over a 365-day season. Farming life, succession, and out-of-lens enterprises are excluded. Every documented mechanic was treated as suspect until a live caller and a cash/receivable/NAV/buyer-standing effect were traced.

## Design docs read

`lat.md/livestock.md`, `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/catalog-domains.md#Products, markets, and finance`.

README.md and the non-test `lat.md/` corpus were read for world/phase-clock/settlement intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Stage index

- [Stage 1 — Orientation — grade and yield before sale](stage-01-orientation.md)
- [Stage 2 — Product existence](stage-02-product-existence.md)
- [Stage 3 — Wool price](stage-03-wool-price.md)
- [Stage 4 — Fish grade](stage-04-fish-grade.md)
- [Stage 5 — Grade multipliers](stage-05-grade-multipliers.md)
- [Stage 6 — Processor acceptance](stage-06-processor-acceptance.md)
- [Stage 7 — Dressing yield](stage-07-dressing-yield.md)
- [Stage 8 — Settlement and evidence](stage-08-settlement-and-evidence.md)

- [Findings and fixes](findings-and-fixes.md)

## Top findings

- **High** — Dressing yield is a fixed literal with no state or tool path
- **Medium** — Fish is off-catalog and its projected grade/thresholds are unpublished
- **Medium** — Animal-product quote in observation is zero because market prices are crop-only

## How results were obtained

- **Source-verified:** exact `file:line` citations and live-caller chains, from current `src/` (not from prior audit folders).
- **Runtime-probed:** the fixed-seed 365-day run reproduced the committed seed-1 baseline byte-for-byte, and a pure-helper probe resolved the grade tables; the `--seed 1` year itself exercised only `corn_early`, so no animal-grade sale was dispatcher-observed by this audit.
- **Artifact-backed:** committed `docs/reference/scripted-year-baseline.json` values, replayed by `reference:check` but not re-run by this audit.

## Blockers

No operator-authorised live model was used; the workspace mount blocks direct `bun` reads, so runtime evidence came from a byte-identical local source snapshot. The seed-1 year exercises crops only, so no animal-grade dispatcher sale was observed; all mechanic-level claims are source-verified and helper-probed, and the committed lens delta is seed 3 and proxy-based.
