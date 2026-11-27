# Entity readiness audit — biogas digester (`biogas-digester`, energy)

## Overall verdict

**Partially functional** — Technical support: **Partially functional — the build gate, once-per-year flat cash, digestate lot→soil and NAV are real; one observation field is mislabeled.** Economic viability: **Not established — cash-negative by source-derived year-one arithmetic (−1,000,000¢ before operating costs); no runtime season was probed.**.

## Persona and evidence basis

Persona: 100+ head herd builds one digester in a 365-day `standard` season; opening 60-head layer herd requires `buy_livestock` first, cash 10,000,000¢ covers 2,000,000¢ capital. Fixed seed and horizon were not probed. Prior packs were consulted only after source findings were formed; their stale claims (unregistered digestate codes, missing status fields, missing digester invariants, single-sale-gate caller) are recorded as historical, not current.

## Stage index

1. [Stage 01 — Identity and profile](stage-01-identity-profile.md)
2. [Stage 02 — Build and head-count gate](stage-02-build-head-gate.md)
3. [Stage 03 — Flat revenue and settlement](stage-03-flat-revenue-settlement.md)
4. [Stage 04 — Digestate byproduct](stage-04-digestate-byproduct.md)
5. [Stage 05 — NAV and decommission](stage-05-nav-decommission.md)
6. [Stage 06 — Observation and alerts](stage-06-observation-alerts.md)
7. [Stage 07 — Failure modes and recovery](stage-07-failure-modes-recovery.md)
8. [Stage 08 — Profit, invariants and repeatability](stage-08-profit-invariants-repeatability.md)

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | four tools registered once each; provider-visible schemas |
| Reachable | Pass | head, power, cash and build gates all handler-side and state-derived |
| Executed | Pass | dispatcher → handler → engine; no work order needed |
| Effective | Pass | flat cash once/year, digestate lot consumed into soil |
| Observable and recoverable | Partial | status complete; `get_observation` mislabels NAV delta (F-BG-01) |
| Settled and durable | Pass | balanced postings, year stamp and digester invariants |
| Repeatable and economical | Technical pass / economics unmeasured | year stamp persists; no runtime probe |

## Top findings

- **F-BG-01 [Medium]** `buildObservation` publishes NAV delta under the annual-revenue key
- **F-BG-02 [Low]** Digester decommission posts proceeds but no decommission liability

The digester is a gated capital structure with a byproduct, not a field conversion or a waste strategy.
