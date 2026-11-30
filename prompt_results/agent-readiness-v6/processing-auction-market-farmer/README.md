# Processing-and-auction market farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Both outlet paths settle real cash/receivables through one authoritative sale gate, engine-derived fees, finite processor slots and a live Night pickup settlement. Two prompt suspicions were refuted: the two processor paths do share capacity, and `settleDueProcessing` has a live Night caller. One Medium gap remains: `send_to_processing` does not read a caller `herdId` and picks the first species-matching herd, so an agent cannot target a specific pen (PA-01). Two Low items: weight advice is advisory-only (PA-02) and no outlet counterfactual exists (PA-03). **Source-only** audit; no runtime success claimed.

- **Technical support:** Partially functional — processor/auction/settlement execute; herd targeting and advice wiring are incomplete.
- **Economic viability:** Not verifiable — committed lens `43-live-animal-auction-farmer` is dated evidence.

## Scope and run parameters

Persona: cull-and-meat seller routing spent layers/culls/meat animals between processor slots and auctions net of fees, respecting capacity and gates. Out of scope: breeding, feeding, health programmes, finished-goods processing. Seed would be `--seed 1`; ruleset `standard`; opening: default livestock opening with sale-ready herds; horizon 365 days. **No probe run — runtime not re-probed.**

## Method and evidence labels

Current `lat.md/` implementation-map docs, root `README.md`/`CHANGELOG.md`, and current `src/` registry, dispatcher, livestock-processing, sale-gate, market-system, market-rhythm, observe and invariant symbols were read directly. Prior findings were leads only. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 1 | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Processor path | Partially functional | [stage-2-processor-path.md](stage-2-processor-path.md) |
| 3 | Auction path | Fully functional | [stage-3-auction-path.md](stage-3-auction-path.md) |
| 4 | Sale gates | Fully functional | [stage-4-sale-gates.md](stage-4-sale-gates.md) |
| 5 | Weight advice | Partially functional | [stage-5-weight-advice.md](stage-5-weight-advice.md) |
| 6 | Settlement | Fully functional | [stage-6-settlement.md](stage-6-settlement.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- **PA-01 (Medium):** `send_to_processing` ignores caller `herdId`; first species-matching herd is debited.
- **PA-02 (Low):** `weightClassAdvice` is advisory-only with no live sale/cull timing caller.
- **PA-03 (Low):** no processor-vs-auction net-proceeds counterfactual.

## Now-fixed / refuted since prior audits

- Prompt suspicion "two processor handlers do not share capacity": **refuted** — both call `processorCapacityForState`/`processorDeliverySlots` (source-verified).
- Prior "private settlement helper has no live Night caller": **refuted** — `settleDueProcessing` is called at `engine/market-system.ts:324` (source-verified).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 1, Low 2. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
