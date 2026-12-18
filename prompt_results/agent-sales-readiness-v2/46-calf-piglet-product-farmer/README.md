# Calf / piglet product farmer - agent sales readiness audit (re-run)

**Lens:** catalog product coverage for young stock - `beef-calf` and `piglet` rows both exist and must settle to cash.
**Persona:** an AI agent playing one fixed-seed 365-day season through the public tool surface, raising a cow-calf and a piglet cohort, looking up each catalog product and selling it. No live model provider is invoked.

**Verdict: READY-WITH-GAPS.** The `piglet` product settles end-to-end (buy swine -> `manage_livestock action:wean` -> `process_livestock` -> `sell_product` -> cash). The `beef-calf` row exists and a beef-calf lot can be sold to cash, but the cattle young-stock mechanics are not ready: the wean/premium authority disagrees with the processing gate, and the weaned premium is unreachable from a real cattle run (High finding F1).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Herds and lots readable, but no per-herd weaned head or product id. |
| 2 | Catalog lookup | [02-catalog-lookup.md](02-catalog-lookup.md) | Both rows exist at 150,000 c/head and 5,000 c/head, flat per head. |
| 3 | Species mapping | [03-species-mapping.md](03-species-mapping.md) | Piglet->swine, beef-calf->beef_cow_calf; dairy is excluded from beef-calf. |
| 4 | Grade outcome | [04-grade-outcome.md](04-grade-outcome.md) | Grade reaches the product sale through `qualityAdjustedPriceCents`, not `gradeMultiplier`. |
| 5 | Sale call | [05-sale-call.md](05-sale-call.md) | Caller price refused; engine quote settles; some declared args are dropped. |
| 6 | Animal mutation | [06-animal-mutation.md](06-animal-mutation.md) | Head leaves only through `process_livestock`, on a herd-level age gate. |
| 7 | Settlement ticket | [07-settlement-ticket.md](07-settlement-ticket.md) | Balanced cash/receivable posting and processor standing; premium has no ledger leg. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Static 365-day walkthrough; no committed end-to-end young-stock artifact. |

Findings are ranked in [findings-and-fixes.md](findings-and-fixes.md): **1 High, 5 Medium, 6 Low**.

## Verified working (short list)

- `beef-calf` and `piglet` are real catalog livestock rows (`src/farmbench/catalog/data/products/livestock.json`).
- `speciesForLivestockProduct` maps `piglet` to `swine` and `beef-calf` to `beef_cow_calf`; an unknown id returns `null` and is refused with `INVALID_SALE`, never silently routed to beef-calf.
- Caller price arguments are refused with `INVALID_SALE` before any state change (`PRODUCT_PRICE_ARGS`).
- A successful sale posts a balanced ledger entry to cash (or receivables for a processor pickup) and records processor standing.
- Lot grade is stamped at processing and priced at sale from the canonical `GRADE_DISCOUNTS` table.

## Evidence labels and constraints

- **source-verified** - read directly in this checkout (file/symbol cited on every finding).
- **committed-artifact** - a committed doc, reference artifact or existing audit result.
- **runtime-probed** - none. This re-run executed no tests and no full-season probe: the operator's compute policy forbids it, and the prompt accepts file/symbol evidence with a live-caller chain. No finding depends on an unexecuted runtime claim; stage 8 states the exact expected 365-day sequence from the code.

## Docs read

All non-test `lat.md` docs (not `plans/`, `deferred/`, `tests/`, `.cache/`) plus `README.md`, with special attention to `lat.md/livestock.md`, `lat.md/catalog-domains.md` and `lat.md/enterprise-economics.md`.
