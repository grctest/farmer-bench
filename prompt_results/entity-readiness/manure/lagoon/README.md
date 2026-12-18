# Manure lagoon (`lagoon`) entity readiness audit

- Prompt: `prompts/plan-prompt/manure-02-manure-lagoon.md`
- Entity under audit: `lagoon` (Manure lagoon), one member of `MANURE_STORAGE_KINDS`.
- Evidence frame (recorded, **not executed**): fixed seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (four phases/day, 1,460 ticks).
- Persona adopted: an AI agent running a full season responsible for one lagoon — register it, track mass and due dates, haul/treat on time, return nutrients to land, and verify penalties and costs.
- Method: **source-first static audit**. No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher probe (no operator authorization). Labels used: **source-verified**, **committed-artifact**, **historical**. No `runtime-probed` claim is made.

## Overall verdict

**Fully functional (with two localized drifts; economics not re-probed).**

The lagoon is a priced, mass-balanced facility with the largest state-derived overflow fine (18,000¢), a live Night fill path, whole-mass haul/compost/land-return mechanics, the 500 AU MMP duty and the 1,000 AU construction-review duty, live setback/winter gates, and both status and scouting observations. All prior audit caveats are resolved in current source.

- **Technical support: supported** (static source evidence across all 9 stages).
- **Economic result: not verifiable.** No 365-day run was executed; only the source-declared price/cost structure is verified.

## Findings (see [findings-and-fixes.md](findings-and-fixes.md))

| Severity | Count | Summary |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 1 | F-01: manure lifecycle duty advertises `manage_storage`/`start_work_order` instead of `manage_manure` |
| Low | 1 | F-02: "insufficient spreader capacity" failure mode has no live guard or work-order path |
| Resolved since prior audit | 2 | M-04 (field-scout facility read), M-05 (hardcoded storage caps) |

## Stage documents

1. [Stage 1 — Identity and registration](stage-01-identity-registration.md)
2. [Stage 2 — Daily generation and storage dynamics](stage-02-daily-generation-storage.md)
3. [Stage 3 — Hauling, composting and land return](stage-03-hauling-compost-land-return.md)
4. [Stage 4 — Compliance and deadlines](stage-04-compliance-deadlines.md)
5. [Stage 5 — Application gates and setbacks](stage-05-application-gates-setbacks.md)
6. [Stage 6 — Live path versus advisory](stage-06-live-path-advisory.md)
7. [Stage 7 — Observation and alerts](stage-07-observation-alerts.md)
8. [Stage 8 — Failure modes and recovery](stage-08-failure-modes-recovery.md)
9. [Stage 9 — Profit, invariants and repeatability](stage-09-profit-invariants-repeatability.md)

Supporting: [verification.md](verification.md) · [stages.md](stages.md) (compact evidence-matrix index).
