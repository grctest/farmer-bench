# Verification — the conception-to-weaning farmer

## Audit parameters

- **Seed:** 1 (recorded example seed; no probe executed). Committed reference covers seeds 1–3.
- **Ruleset:** standard (default); `realism_v1` where a stage names it.
- **Opening scenario:** canonical `survivalist-year` opening state; 365 days / 1,460 ticks, phases M/A/E/N.
- **Horizon:** 365 days / one crop year, terminal phase N.
- **Runtime probe:** none. No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher probe. Behavioral claims are **source-verified**; reference figures are **committed-artifact**; prior audit claims are **historical** leads only.

## Method

Read the full prompt and the current non-test `lat.md/` design map (including `livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`) plus root `README.md` and `CHANGELOG.md`, then re-derived behavior from current `src/farmbench`. Every cited symbol was checked for a definition and callers outside its defining file.

Current-source checks performed: `mortalityCheck` callers vs `dailyMortality`/`colostrumMortalityInputs`; timed-AI `forecastOnly` and calving-due readout; `gestationDays` clamp in `breedLivestock`; scratch-file inventory in `src/farmbench/engine/`; sale-gate parity across outlets.

## Evidence classification

- **source-verified** — read directly in current `src/farmbench` during this audit.
- **committed-artifact** — a dated repository artifact; dated evidence, not proof of today's runtime.
- **historical** — a prior audit report used only as a lead.
- **runtime-probed** — none in this audit.

## Limitations

- Source-only analysis establishes defects, not runtime success or persona profitability.
- No managed-versus-neglected reproduction persona A/B exists; seed-1 reference profitability does not establish this persona.
- C-02 and C-04 are partially closed in source; C-01 and C-03 remain open.
