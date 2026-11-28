# Verification — the rotation-planner farmer

## Audit parameters

- **Seed:** 1 (recorded example seed; no probe executed). Committed reference covers seeds 1–3.
- **Ruleset:** standard (default); `realism_v1` where a stage names it.
- **Opening scenario:** canonical `survivalist-year` opening state; 365 days / 1,460 ticks, phases M/A/E/N.
- **Horizon:** 365 days / one crop year, terminal phase N.
- **Runtime probe:** none. No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher probe. Behavioral claims are **source-verified**; reference figures are **committed-artifact**; prior audit claims are **historical** leads only.

## Method

Read the full prompt and the current non-test `lat.md/` design map (including `land-water.md`, `crops.md`, `crop-operations.md`, `spatial-realism.md`, `spatial-internals.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`) plus root `README.md` and `CHANGELOG.md`, then re-derived behavior from current `src/farmbench`. Every cited symbol was checked for a definition and callers outside its defining file.

Current-source checks performed: acceptance/diversity callers; harvest fourth-argument wiring; per-field plan amendment forwarding; zone-history helper callers (R-05 now mostly live); invariant groups for plans/tillage.

## Evidence classification

- **source-verified** — read directly in current `src/farmbench` during this audit.
- **committed-artifact** — a dated repository artifact; dated evidence, not proof of today's runtime.
- **historical** — a prior audit report used only as a lead.
- **runtime-probed** — none in this audit.

## Limitations

- Source-only analysis establishes defects, not runtime success or persona profitability.
- No diverse-versus-tight persona A/B exists; seed-1 reference profitability does not establish this persona.
- R-05 is partially closed in source; R-01 through R-04 remain open.
