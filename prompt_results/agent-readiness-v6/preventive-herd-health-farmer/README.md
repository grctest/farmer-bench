# Audit index — The preventive herd-health farmer

Audit of FarmBench's **preventive-medicine veterinarian** strategy: scheduled vaccinations, pregnancy checks, lameness scoring, faecal egg counts (FEC) and somatic-cell tests (SCC), run on time with a working vaccine cold chain, over a 365-day season.

- **Report folder:** `prompt_results/agent-readiness-v6/preventive-herd-health-farmer/`
- **Audit mode:** source-only. No tests, no full check chain, no live model/provider call, and **no fixed-seed dispatcher probe** (operator did not authorize one). Runtime behavior was **not re-probed**; every material claim is labelled by evidence class below.
- **Verdict:** **Partially functional** — the advertised end-to-end loop (schedule → diagnostic → vaccinate → cold chain → coverage → disease risk → sale gate → ledger → observation) is wired through the live registry and Night systems, but the specific "never-sick herd" edge is capped by several source-verified design gaps.
- **Technical support:** functional core with identified defects (details in stage docs).
- **Economic viability:** **not established**; source arithmetic shows an empty programme reports 100% coverage while conferring no protection, and programme vaccination is capped at 25% coverage for one of four/five pathogens. Neither seed-1 nor generic reference profitability is claimed.

## Evidence classes used

- **source-verified** — derived by reading current source files and symbols in this repo today.
- **committed-artifact** — from `lat.md/`, `README.md`, `CHANGELOG.md` as dated design docs; not proof of today's runtime.
- **historical** — the "Current implementation notes" in the prompt (prior-audit leads).
- **runtime-probed** — none in this audit.

## Seed / ruleset / opening scenario / horizon

From committed artifacts and source defaults (**source-verified** where code was read, otherwise **committed-artifact**):

- Seed: `resolveSeed` defaults to fallback `'1'` in fixed mode (`src/farmbench/settings.ts`, per `lat.md/cli-and-operations.md`) — **committed-artifact**, not re-probed.
- Ruleset: `full` observability, `baseline` perturbation, `pragmatist` stance (`resolveRunSettings` default per `lat.md/cli-and-operations.md`) — **committed-artifact**, not re-probed.
- Opening scenario: default seeded farm with at least one livestock herd required to expose the health tools (`herdHealthToolEntries` `available: state.livestock.length > 0`; `LIVESTOCK_ONLY_TOOLS` + `hasDomain(state,'livestock')` in `src/farmbench/tools/registry.ts`) — **source-verified**.
- Horizon: 365 days, 4 phases/day, 1,460 ticks (`README.md`) — **committed-artifact**; `absoluteDay(yearIndex, day) = yearIndex*365 + day` in `herd-health-programme.ts` and `livestock-disease.ts` — **source-verified**.

## Documents

| File | Stage |
| --- | --- |
| `01-orientation.md` | Stage 3.1 — `get_herd_health_status`, `get_herd_status`, `get_observation` |
| `02-scheduling.md` | Stage 3.2 — `schedule_health_programme` |
| `03-diagnostics.md` | Stage 3.3 — `run_herd_diagnostic` |
| `04-vaccination-routing.md` | Stage 3.4 — vaccinate route comparison |
| `05-cold-chain.md` | Stage 3.5 — fridge, efficacy, Night |
| `06-coverage.md` | Stage 3.6 — farm-wide vs per-herd coverage |
| `07-profit.md` | Stage 3.7 — costs, disease, sales, NAV |
| `findings-and-fixes.md` | Ranked findings, exact symbol fixes, regression scenarios, resolved-since-prior-audit |
| `verification.md` | Verification method, gate matrix, what was and was not re-probed |
