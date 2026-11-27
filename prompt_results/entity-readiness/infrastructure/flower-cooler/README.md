# Entity readiness audit — flower cooler (`flower_cooler`)

## Overall verdict

**Not functional.** Technical support: **Not functional** for the flower cooler as specified — current source has no `flower_cooler` asset kind, no bunch-capacity structure, no nightly cooler-decay caller and no enabling-tool gate, so the entity cannot be built, observed, gated or settled. Adjacent flower-lot mechanics (catalog-derived holding setpoints, nightly grade decay, grade-aware sale pricing) are partially functional but are not a cooler. Economic viability: **Not verifiable** — there is no cooler cost/asset/NAV loop and no runtime season was executed.

The prompt premise is confirmed: the current source has no `flower_cooler` asset kind, no bunch capacity field and no cooler-specific nightly caller. These are recorded as **Critical/High** findings with exact fixes below. The cooler is not mistaken for a grain bin, root cellar or greenhouse: those paths are bushel/ac/farmstead based and are explicitly not reused.

## Persona and evidence basis

Fixed seed: none required for the adjacent lot decay (it is deterministic from persisted setpoints); no dispatcher probe authorized. Ruleset: `standard`. Opening scenario: canonical opening (scenario.ts:83-130), which has no cold store. Horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or full check chain was run.** All claims are **source-verified**; no claim is **runtime-probed**.

## Stage index
1. [Stage 1 — Identity, catalog and discovery](stage-1-identity-catalog-discovery.md)
2. [Stage 2 — Construction, cash, lead and placement](stage-2-construction-cash-lead-placement.md)
3. [Stage 3 — Capacity in bunches and the entry gate](stage-3-bunch-capacity-entry-gate.md)
4. [Stage 4 — Holding temperature and relative humidity](stage-4-holding-temperature-humidity.md)
5. [Stage 5 — Nightly decay and grade/spoilage](stage-5-nightly-decay-grade-spoilage.md)
6. [Stage 6 — Decay-to-price](stage-6-decay-to-price.md)
7. [Stage 7 — Inspection, failure, repair and weather](stage-7-inspection-failure-repair-weather.md)
8. [Stage 8 — The cooler as an enabling tool](stage-8-enabling-tool.md)
9. [Stage 9 — Operating cost and labour](stage-9-operating-cost-labour.md)
10. [Stage 10 — Observation and recovery](stage-10-observation-recovery.md)
11. [Stage 11 — Resale and NAV](stage-11-resale-nav.md)
12. [Stage 12 — Failure modes and recovery](stage-12-failure-recovery.md)
13. [Stage 13 — Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md)

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Results by gate (summary)

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | no cooler tool/entry in the registry |
| Reachable | Fail | no build action and no structure to place |
| Executed | Fail | no cooler mutation; lot holding is a separate per-lot write |
| Effective | Fail | no cooler state changes production/quality/risk |
| Observable and recoverable | Partial | lot setpoints/grade visible; no cooler load/condition/failure view |
| Settled and durable | Fail | no cooler cash, NAV or resale bucket |
| Repeatable and economical | Not verifiable | no cooler loop and no runtime season |

## Top findings

- **F-C1 [Critical]** No `flower_cooler` asset kind, structure or bunch-capacity field exists
- **F-C2 [High]** No bunch-capacity entry gate or over-capacity rejection
- **F-C3 [High]** Cooler is not an enabling tool — grading/sale tools never require it
- **F-C4 [High]** No construction cost, operating cost, NAV or resale for a cooler
- **F-C5 [Medium]** Holding setpoints are per-lot, not a cooler asset with failure/weather path

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Stage documents carry the full trace and evidence matrix.
