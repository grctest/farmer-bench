# Activated-domain invariants — agent-readiness audit

**Lens:** invariants, profit opportunities and standing Night automations stay
correct when the eight real optional domains (farm, livestock, apiary, bees,
machinery, storage, manure, aquaculture) activate.

**Persona:** an AI agent running a fixed-seed (`--seed 1`) 365-day season through
the public tool surface, activating each real optional domain and checking for a
validator, a visible opportunity and a Night effect.

**Evidence policy for this run:** source-verified static traces only. Per the
operator's hard constraints, **no tests were run and no fixed-seed dispatcher
probe was executed**; runtime behaviour was not re-probed. No live model or
provider API was called. Every finding therefore cites a file/symbol pair and
its live-caller chain (caller included), not a probe result. The prior report in
this folder was treated as a historical lead only.

**Verdict: READY-WITH-GAPS.** All eight real domains derive from state presence
and are validated by the single hub `assertStateInvariants`. Coverage is uneven
past that: manure activates with no profit lever; apiary/bees and aquaculture
have no standing automation rule or Night automation asset; capability
reporting and agent-visible Night-execution evidence have specific gaps.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `domains`, `capabilities`, `opportunities` are published in `Observation`; no per-domain grouping and no Night status. |
| 2 | Domain activation | [02-domain-activation.md](02-domain-activation.md) | Each domain grows from a concrete registered tool write into `activeDomains`. |
| 3 | Invariant coverage | [03-invariant-coverage.md](03-invariant-coverage.md) | Hub delegates per domain; capability guard is tautological. |
| 4 | Opportunity coverage | [04-opportunity-coverage.md](04-opportunity-coverage.md) | Recomputed per call; manure has no lever, relevance duplicates activation. |
| 5 | Automation coverage | [05-automation-coverage.md](05-automation-coverage.md) | Asset-bound Night rules cover livestock/manure/storage/machinery, not apiary or aquaculture. |
| 6 | Per-domain seam matrix | [06-per-domain-seam-matrix.md](06-per-domain-seam-matrix.md) | Validator / opportunity / Night effect table for all eight domains. |
| 7 | Invisible-domain check | [07-invisible-domain-check.md](07-invisible-domain-check.md) | No domain fully invisible; several partially invisible. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Effects settle and fail fast, but the agent cannot see Night execution status. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings
(includes a **Resolved since prior audit** subsection), and exact file/symbol
fixes.

## Evidence labels

- **source-verified** — read in this checkout; cited with a live-caller chain.
- **committed-artifact** — a `lat.md` design doc or committed artifact.
- **runtime-probed** — none this run (operator constraint).
- **historical** — the prior report in this folder, used only as a lead.
