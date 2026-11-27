# Processing-and-auction market farmer — agent readiness v6 (source-first re-audit)

## Overall verdict: Partially functional

Processor delivery and auction are live with engine-derived fees, finite shared slot capacity, seeded bids, a single authoritative sale gate and a Night receivable settlement that clears once. Auction and processor handlers ignore caller economics and reject unsold/duplicate work. The main defect is targeting: `send_to_processing` selects the first species-matching herd with enough head and never reads a caller `herdId`, so an agent cannot route a specific pen. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — outlet mechanics and settlement are live; herd targeting and weight-timing advice are advisory/implicit.
- **Economic viability:** Not verifiable — no authorized fixed-seed outlet-discipline counterfactual; committed reference seeds 1–3 are unprofitable (committed-artifact).

## Scope and run parameters

Persona: cull-and-meat seller routing spent layers/culls between processor slots and auctions, net of fees, with capacity and sale-gate respect. Out of scope: breeding, feeding, health programmes, finished-goods processing, household/succession. Horizon 365 days. Any authorized probe would use `--seed 1`; **no probe was run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md` and current `src/` registries, processing/auction engine, sale gate, market Night settlement, advice tools and settlement code were traced. Prior audits were historical leads only. No `bun test`, check chain, CLI, provider or probe was run. Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Processor path | Partially functional | [stage-2-processor-path.md](stage-2-processor-path.md) |
| 3 Auction path | Fully functional | [stage-3-auction-path.md](stage-3-auction-path.md) |
| 4 Sale gates | Fully functional | [stage-4-sale-gates.md](stage-4-sale-gates.md) |
| 5 Weight advice | Partially functional | [stage-5-weight-advice.md](stage-5-weight-advice.md) |
| 6 Settlement | Fully functional | [stage-6-settlement.md](stage-6-settlement.md) |
| 7 Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- **PA-01 (Medium):** `send_to_processing` ignores a caller `herdId` and picks the first species-matching herd with enough head.
- **PA-02 (Low):** `weightClassAdvice` is advisory-only with no live timing caller; it cannot invent a price or bypass a gate (correct) but produces no realized decision.
- **PA-03 (Low):** no processor-vs-auction net-proceeds counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
