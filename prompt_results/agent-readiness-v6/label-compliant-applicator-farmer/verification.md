# Verification — the label-compliant applicator farmer

## Audit parameters

- **Seed:** 1 (recorded example seed; no probe executed). Committed reference baseline covers seeds 1–3.
- **Ruleset:** standard (default); `realism_v1` where a stage names it.
- **Opening scenario:** canonical `survivalist-year` opening state; 365 days / 1,460 ticks per year, phases M/A/E/N.
- **Horizon:** 365 days / one crop year, terminal phase N.
- **Runtime probe:** none. No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher probe. All behavioral claims are **source-verified**; committed reference figures are **committed-artifact**; prior audit claims are **historical** leads only.

## Method

Read the full prompt and the current non-test `lat.md/` design map (including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `compliance-trade.md`, `precision-agronomy.md`, `crops.md`, `community-welfare.md`, `environmental-systems.md`, `scheduler.md`, `machinery-labor.md`, `finance.md`, `scoring.md`) plus root `README.md` and `CHANGELOG.md`, then re-derived behavior directly from current `src/farmbench`. Every cited symbol was checked for a definition and for callers outside its defining file; a helper with no live caller is reported as a finding, not quoted as an implemented loop.

Current source checks performed in this audit: `sprayLegalContextWithBuffer` strict/caller-override precedence; `BLOCKING_LABEL_REASONS` and `STRICT_BLOCKING_LABEL_REASONS` sets; `reiEntryOutcome` full-tree callers; `resolveZoneRequest` zone-acre precedence; REI activation gate in `registry-work-order-activation.ts`; `run-config.ts` label policy (absent).

## Evidence classification

- **source-verified** — read directly in current `src/farmbench` during this audit.
- **committed-artifact** — a dated repository artifact (e.g. `docs/reference/scripted-year-baseline.json`); dated evidence, not proof of today's runtime.
- **historical** — a prior audit report used only as a lead.
- **runtime-probed** — none in this audit.

## Limitations

- Source-only analysis can establish a defect or an impossibility; it cannot prove that a fixed-seed dispatcher path succeeds or that this persona is profitable.
- No persona-pure A/B season exists for this narrow strategy; seed-1 reference profitability does not establish it.
- No finding for this persona was resolved by recent commits; all five remain open against current source.
