# Entity readiness audit — biogas digester (`energy/biogas-digester`)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — the build gate, once-per-year flat cash, digestate lot→soil and NAV are live and state-derived; one observation field is mislabeled and decommission leaves no digester liability. Economic viability: **Not established** — source-derived year-one cash is −1,000,000¢ before operating costs; no fixed-seed 365-day run was probed.

## Persona and evidence basis

Persona: a 100+ head herd builds one digester inside a 365-day `standard` season; opening herd is below the 100-head gate so `buy_livestock` is the enabling tool, and opening cash must cover 2,000,000¢ capital. Seed, ruleset (`standard`), opening scenario and 365-day horizon were recorded for source-derived arithmetic only. No `bun test`, full check chain, dispatcher probe or live provider was run; runtime behavior is **not re-probed**. Prior packs were consulted only after source findings were formed.

Evidence labels: **source-verified** (current `src/`), **committed-artifact** (dated CHANGELOG/golden evidence), **runtime-probed** (none), **historical** (prior packs).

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
| Exposed | Pass | one entry each for the four digester tools; provider-visible schemas |
| Reachable | Pass | head, power, cash and single-build gates all handler-side and state-derived |
| Executed | Pass | dispatcher → handler → engine mutation; no work order required |
| Effective | Pass | flat cash once/year; digestate lot consumed into soil state |
| Observable and recoverable | Partial | status complete; `get_observation` mislabels NAV delta (F-BG-01) |
| Settled and durable | Pass | balanced postings, year stamp, condition-bound NAV |
| Repeatable and economical | Technical pass / economics unmeasured | year stamp persists; no runtime season probed |

## Top findings

- **F-BG-01 [Medium]** `buildObservation` publishes the 200,000¢ NAV delta under the `digesterAnnualRevenueCents` key (true flat payment 1,000,000¢).
- **F-BG-02 [Low]** Digester retirement posts disposal proceeds but creates/settles no digester decommission liability.

## Now-fixed items

None in this entity. Prior-pack claims about unregistered digestate codes, missing `digesterStatus` fields, missing digester invariants and a single-sale-gate caller were re-checked and are not present in current source (see `verification.md`).

The digester is a gated capital structure with a byproduct — not a field conversion or a waste strategy.
