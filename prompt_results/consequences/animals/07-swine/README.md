# Consequence audit — swine (`07-swine`)

## Overall verdict

**Partially functional.** The audited source implements a dense set of live, persisted swine consequences — housing caps and bunk space, `careStatus` feed/water debt, complete-ration and feed-hazard scoring, nightly disease with density multiplier, `settleMortality` with carried debt, pen manure accrual and field spread, MMP deadlines and inspection fines, and a unified sale/processing gate. It does not implement a dedicated pork carcass grade, direct pen-to-pen SEIR contagion, or a swine-specific fire/spill state mutation, and one documented status helper (`herdRationStatus`) has no caller. These gaps are source-verified, not runtime claims.

## Technical-support result

Technical support is **partially functional**: every named handler, Night caller and persisted seam needed to start a swine consequence chain is present and reachable from `TOOL_REGISTRY` through the public livestock and processing tools. Observability (`get_herd_status`, `careStatus`, `assessBunkSpace` readouts, sale-gate codes with `livestockSaleEnablingTool`) is live. The missing seams above limit full-gate passage for grading and cross-pen contagion; they do not crash the harness.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source-derived arithmetic can prove that an overstocked, starved, diseased or withdrawn herd is downgraded or refused, and that feed/vet/disposal costs post through `postLedgerEntry` and feed NAV via `computeNav` and `forcedLiquidationNav`. It cannot prove that a dispatched run reaches profitability on any seed. No dispatcher probe was authorized or run.

## Run identity

- Seeds: `1`, `2`, `3` (recorded identity only; not replayed).
- Ruleset: `standard`; realism_v1 used only where `poultryHpaiDrawEnabled`-style extra seams matter (none for this audit).
- Opening scenario/detail: full observability, `herd` livestock detail, baseline perturbation, standard difficulty, pragmatist stance.
- Horizon: 365 days; 730 days noted for multi-year carcass/herd carry-over assertions.
- Runtime: **not re-probed** — no dispatcher probe, no tests, lint, typecheck, `lat check`, full check chain or providers.

## Evidence classes

- **source-verified** — claim traced to a real exported symbol and caller in current `src/`.
- **committed-artifact** — claim read from shipped catalog/CHANGELOG text without execution.
- **historical** — prior report or plan text; used only as a lead, never as current proof.
- **runtime-probed** — none in this audit.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5 Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6 Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7 Recoverable at real cost | Fully functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
