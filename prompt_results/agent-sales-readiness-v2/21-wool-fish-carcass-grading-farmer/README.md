# Audit pack — 21-wool-fish-carcass-grading-farmer

Re-run of the 21 sales/valuation audit prompt against the **current** `src/` and non-test `lat.md` tree. This pack fully replaces the prior stale content.

## Lens

Lot grades and dressing yields set animal-product value; check which products and grading paths actually exist.

Design docs consulted for intent: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`, plus root `README.md`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict

**PARTIAL** — Wool, carcass and fish grade-to-cash chains are live, but dressing yield is a hardcoded literal, fish has no catalog SKU or published grade in observation, the animal-product quote in `saleableLots` is zero, and the published lens counterfactual is a synthetic wool lot.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Findings summary

| ID | Severity | Status | Finding | Stage |
|---|---|---|---|---|
| F-01 | High | OPEN | Dressing yield is a fixed literal with no state or tool path | 2,7,8 |
| F-02 | Medium | OPEN (price sub-issue fixed) | Fish has no catalog SKU; projected grade and health thresholds unpublished | 1,2,4 |
| F-03 | Medium | OPEN | Animal-product quote in `saleableLots` is zero | 1 |
| F-04 | Medium | OPEN | Published lens counterfactual is a synthetic wool lot, not a grading season | 8 |
| F-05 | Low | OPEN | `WOOL_CENTS_PER_LB` duplicates the catalog price | 3 |
| F-06 | Info (works) | WORKS | Live wool/carcass/fish grade and settlement chain | 3,4,5,6 |

Full severity-ranked detail, exact file/symbol fixes and removed/resolved items: [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

- [Orientation](stage-01-orientation.md)
- [Product existence](stage-02-product-existence.md)
- [Wool price](stage-03-wool-price.md)
- [Fish grade](stage-04-fish-grade.md)
- [Grade multipliers](stage-05-grade-multipliers.md)
- [Processor acceptance](stage-06-processor-acceptance.md)
- [Dressing yield](stage-07-dressing-yield.md)
- [Settlement and evidence](stage-08-settlement-and-evidence.md)

## Re-run scope notes

- Persona out of scope: farm home life, post-death succession, and all domains outside the stated lens.
- No source, test, config, `lat.md`, prompt, golden or reference artifact was modified by this audit; only this pack's documents were rewritten.
