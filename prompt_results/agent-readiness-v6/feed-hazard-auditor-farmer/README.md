# Feed-hazard auditor farmer — agent readiness v6

## Overall verdict

**Partially functional.** Technical support for feed screening is real but incomplete; economic viability is **Not verifiable** in a source-only audit.

- **Technical support:** Partially functional. Feed-time hazard codes, persisted-lot night downgrades, named notices, mycotoxin readouts and real `dry`/`aerate` mitigation are live. There is no physical lot quarantine/hold/disposal action, no feed-hazard observation alert, and feed-time `moldRisk` is caller-supplied rather than lot-derived.
- **Economic viability:** Not verifiable. No fixed-seed screen-vs-hazard A/B is run here; avoided health/mortality losses are not credited to a scoring bucket, and seed-1 profitability is not established by source reading.

## Scope

One narrow strategy: refuse contaminated/dangerous rations and stored lots, mitigate or substitute, and avoid health cuts, condition drift and mortality across 365 days. Out of scope: ration optimisation, breeding, health programmes, marketing, home life and succession.

## Method and evidence

Source-only current-tree analysis. Read prompt 77 in full; non-test `lat.md/` docs (notably `nutrient-herd-detail.md`, `livestock-systems.md`, `livestock.md`, `crops.md`, `compliance-trade.md`, `land-water.md`, `environmental-systems.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md` and `CHANGELOG.md`, then traced `TOOL_REGISTRY` → dispatcher → handler → engine → tick/Night → observation → ledger/scoring → invariants. Prior `agent-readiness-v4/` material was consulted only after current-source analysis and only as a lead. No `bun test`, full check chain, CLI command, script, runtime probe or live provider was run. Evidence labels: **source-verified** (traced in current source) and **historical** (prior lead only); no claim is **runtime-probed** or **committed-artifact**-based for current behavior.

## Severity counts

Critical 0 · High 4 · Medium 3 · Low 0.

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Triggering | Partially functional | [stage-2-triggering.md](stage-2-triggering.md) |
| 3 | Health cuts | Functional | [stage-3-health-cuts.md](stage-3-health-cuts.md) |
| 4 | Condition and mortality | Partially functional | [stage-4-condition-and-mortality.md](stage-4-condition-and-mortality.md) |
| 5 | Quarantine and replacement | Partially functional | [stage-5-quarantine-and-replacement.md](stage-5-quarantine-and-replacement.md) |
| 6 | Mycotoxin path | Partially functional | [stage-6-mycotoxin-path.md](stage-6-mycotoxin-path.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- FH-77-1 (High): no public lot quarantine, hold, disposal or replace action; refusal is not an auditable physical hold.
- FH-77-2 (High): feed-time `moldRisk` is caller-supplied and not derived from persisted lot moisture/spoilage.
- FH-77-3 (High): no feed-hazard alert or hazard flag in `buildObservation`/`get_inventory`; screening state is only partly visible.
- FH-77-4 (High): avoided health/mortality losses have no scoring bucket or profit lever; persona economics not established.
- FH-77-5 (Medium): `feedHazard` pure helper knows only four legacy ingredient strings, while the live tick uses persisted lot state.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
