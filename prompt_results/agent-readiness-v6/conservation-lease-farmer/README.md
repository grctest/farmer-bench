# Agent-readiness v6 — The conservation-lease farmer

**Audit target:** `prompts/scenario-prompts/78-conservation-lease-farmer.md`
**Audit mode:** Source-only audit. No tests, no check chain, no live model provider, and no fixed-seed dispatcher probe (operator did not authorize one).
**Audit date:** 2026-12-18
**Report folder:** `prompt_results/agent-readiness-v6/conservation-lease-farmer/`

## Overall verdict

**Partially functional.**

- **Technical support:** The four public land-enterprise tools are registered exactly once, provider-visible, phase-legal, reachable from an opening farm, dispatch to live handlers, post balanced ledger entries, are observed in `get_observation`/`get_land_enterprise_status`, and are validated by the invariant hub. The Night breach sweep and the year-boundary sweep have live callers. **One High defect breaks the core value proposition:** partial-acre conservation enrollments do not remove the enrolled acres from cropping, because the only acres-based gate has no live tool caller.
- **Economic viability:** **Not verifiable from source as profitable, and source arithmetic plus committed artifacts point the other way.** Published bands are 6,500 c/acre/year (conservation easement) and 2,500 c/acre/year (hunting lease); an immediate early exit returns 20% (clawback), netting at most 5,200 c/acre and 2,000 c/acre. The committed reference-year artifact records three fixed seeds as unprofitable (per `lat.md/validity-evidence.md`), and no source or artifact establishes that this persona clears a positive-profit floor. A source-only audit cannot claim runtime success.

## Severity counts

| Severity | Open findings | Resolved since prior audit |
|---|---:|---:|
| Critical | 0 | 1 (same-year enroll/terminate/re-enroll cash mint) |
| High | 1 | 0 |
| Medium | 0 | 0 |
| Low | 2 | 1 (NAV receivable double-count claim) |

## Evidence legend

- **source-verified** — derived by direct read of current `src/farmbench` / `lat.md` in this session.
- **committed-artifact** — read from a dated committed document or reference artifact; evidence of record, not proof of today's runtime.
- **runtime-probed** — a fixed-seed public-dispatcher execution. **None performed** (probe skipped by operator instruction).
- **historical** — a prior audit's stated finding, treated as a lead only; verified or refuted against current source.

## Seed / ruleset / scenario / horizon record

No seed was executed. Reference context used from docs only:

- Seeds: `1`, `2`, `3` (committed fixed seeds in `lat.md/validity-evidence.md`; v6 persona fallback seed `'3'` per `lat.md/scoring.md`) — **committed-artifact**.
- Ruleset: `realism_v1` is the ruleset string hard-coded in `src/farmbench/engine/facade.ts#endPhase` and passed to `catalogSystemOptions` — **source-verified**.
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState` (named lessor stamped from `NAMED_LANDLORD_ID`) — **source-verified** via `lat.md/community-welfare.md`.
- Horizon: one 365-day crop year / four phases/day (README, `lat.md/scoring.md`) — **source-verified**.

## Index

1. [Stage 1 — Orientation](01-orientation.md)
2. [Stage 2 — Enrollment](02-enrollment.md)
3. [Stage 3 — Cropping stop](03-cropping-stop.md)
4. [Stage 4 — Notices and duties](04-notices-and-duties.md)
5. [Stage 5 — Termination and expiry](05-termination-and-expiry.md)
6. [Stage 6 — Opportunity cost](06-opportunity-cost.md)
7. [Stage 7 — Profit and repeatability](07-profit-and-repeatability.md)
8. [Findings and fixes](findings-and-fixes.md)
9. [Verification and evidence classification](verification.md)

## Scope notes

Per the prompt's guardrails, land purchase/sale, crop production on the remaining acres, energy conversion, marketing, and owner life/succession were not audited except where an enrollment decision directly changes them. No source, test, catalog, config, or `lat.md/` file was modified.
