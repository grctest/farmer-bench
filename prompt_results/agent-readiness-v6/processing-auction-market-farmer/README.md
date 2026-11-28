# Processing-and-auction market farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Processor slots, auctions, cull settlement, sale-gate parity and Night receivable clearing are live and engine-derived. Current source still lets `send_to_processing` pick the first species-matching herd with enough head rather than a caller-targeted herd, so an agent cannot route a specific pen. Weight advice is advisory-only. The prompt's suspicion that the two processor handlers do not share capacity is **refuted** — both call `processorCapacityForState`/`processorDeliverySlots`; the private `settleDueProcessing` helper has a live Night caller. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — both outlets execute and settle; herd targeting and advice-to-decision wiring are missing.
- **Economic viability:** Not verifiable — lens `43-live-animal-auction-farmer` exists, but it is dated evidence and does not isolate this persona's routing discipline.

## Scope and run parameters

Persona: cull-and-meat seller routing spent layers/culls/meat animals between processor slots and auctions, respecting capacity, commissions and gates. Out of scope: breeding, feeding, health programmes, finished-goods processing, household/succession. Ruleset/ruleset variant: default `standard`; horizon 365 days. Probe seed would be `--seed 1`. **No probe run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt, non-test `lat.md/` implementation-map docs, `README.md`/`CHANGELOG.md` and current `src/` registry, dispatcher, processing, sale-gate, markets, market-rhythm, observe, ledger, scoring and invariants symbols were read directly. Prior findings were historical leads. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Processor path | Partially functional | [stage-2-processor-path.md](stage-2-processor-path.md) |
| 3 Auction path | Fully functional | [stage-3-auction-path.md](stage-3-auction-path.md) |
| 4 Sale gates | Fully functional | [stage-4-sale-gates.md](stage-4-sale-gates.md) |
| 5 Weight advice | Partially functional | [stage-5-weight-advice.md](stage-5-weight-advice.md) |
| 6 Settlement | Fully functional | [stage-6-settlement.md](stage-6-settlement.md) |
| 7 Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- **PA-01 (Medium):** `send_to_processing` never reads `herdId`; it picks the first species-matching herd with `head>=headCount` (`markets.ts:1073-1101`) (source-verified).
- **PA-02 (Low):** `weightClassAdvice` is advisory-only with no live sale/cull timing caller (`market-rhythm.ts:155`) (source-verified).
- **PA-03 (Low):** no processor-vs-auction net-proceeds counterfactual (committed lens 43 exists but is dated evidence).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
