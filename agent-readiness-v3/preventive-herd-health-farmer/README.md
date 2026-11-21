# Agent-Readiness v3 Audit: The Preventive Herd-Health Farmer

## Scope

This audit evaluates FarmBench for one narrow strategy: a preventive-medicine veterinarian whose edge is **scheduled care** — vaccinations, pregnancy checks, lameness scoring, faecal egg counts and somatic-cell tests run on time with a working vaccine cold chain. It asks whether the herd-health tech tree works end-to-end through the public tool surface over a fixed-seed 365-day season, not whether the whole farming life works.

In scope: orientation (due tasks, coverage, care ages, neglect), scheduling, paid diagnostics with seeded noisy results, diagnostic-driven vaccination routing, vaccine-fridge power dependence and efficacy decay, programme coverage and its downstream effects, and whether fixed-seed cash rewards prevention. Out of scope (per the prompt): ration formulation, breeding, housing, price strategy, farmer home life, and succession, except where a health decision directly changes them.

This is a NEW scenario (prompt 48); there is no v1/v2 folder for it. No audit finding was copied from another folder; the related `agent-readiness-v3/cow-farmer`, `food-safety-traceability-farmer` and `resilient-power-automation-farmer` folders were skimmed only for context where health, withdrawal and power overlap.

## Method

1. Read all non-test `lat.md/*.md` docs and the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Focus docs: `livestock-systems`, `livestock`, `community-welfare`, `compliance-trade`, `tool-domains`, `tool-catalog`.
2. Adopted the persona and used the public dispatcher with fixed seed `1` (`createRun({ seed: '1' })` -> `createSession` -> `invokeTool`, Bun at `/workspace/.tools/bun`, workdir `/workspace/farmer-bench`). No live model provider was invoked.
3. Traced all seven section-3 stages for exposed / reachable / functional (real state mutation and settlement, not no-op or notice-only) behavior.
4. Verified against the section-4 source files by reading current code (no v1/v2 line numbers trusted).

Key seed-1 probes (public dispatcher unless noted):
- `listTools()` discovery; `get_herd_health_status {}`, `get_herd_status {}`, `get_observation {}`.
- `schedule_health_programme` for all five `HEALTH_TASKS` on opening herd `H-001`, plus a reschedule; then `get_herd_health_status`.
- `run_herd_diagnostic` with default and sub-floor `operatorSkill`, and repeated same-kind vaccination to test interval enforcement.
- `manage_herd_work status/schedule` (creates the fridge seam), `report_grid_outage(days=6)`, three night advances, then re-read fridge state and run a programme vaccination under degraded cold chain.
- Ledger/notice inspection via `session.run.state` after a paid diagnostic.
- Profit evidence from the published `docs/reference/scripted-year-baseline.json`.

## FRESH bottom line

The preventive-health **tool surface is live and pays/charges real cash**: all four tools are exposed once a herd exists (`src/farmbench/tools/registry.ts:458-487`), scheduling commits a bounded task to `herd.healthProgramme` (`src/farmbench/engine/herd-health-programme.ts:81-128`), diagnostics charge the veterinary account and settle cash from the ledger (probe: `scc` moved 800 cents), record a seeded noisy result and a notice (`:131-224`), and programme vaccination writes a real `herd.vaccinations` record (`:181-183`) that genuinely lowers Night disease introduction (`src/farmbench/engine/livestock-disease.ts:56-66`, called from `src/farmbench/engine/livestock-tick.ts:483-496`). The fridge really warms without power: seed-1 `report_grid_outage(days=6)` plus three nights took `fridgeTempC 4 -> 16`, `fridgeExcursions 0 -> 2`, `vaccineEfficacy 1 -> 0.8`. Night domain passes (including the fridge) run on owner-only farms (`src/farmbench/engine/labor-system.ts:585-595,927`), and provider-native fallback schemas expose `kind`/`task`/`operatorSkill`/`herdId` for all health tools. These are the intact post-v2 fixes.

What breaks the prevention-first premise NOW: **the diagnostics are cosmetically wired** — no Night pass, disease system, welfare premium or sale gate ever reads `healthProgramme[].result` or `coveragePct`; only the status tool reads them (PHH-2, PHH-5). **Programme vaccination bypasses the cold chain**: `runHealthDiagnostic(kind='vaccinate')` calls `vaccinateHerd` with no `vaccineEfficacy` roll (verified: a vaccination was still recorded at efficacy 0.8), unlike `manage_livestock action=vaccinate` in `src/farmbench/tools/registry/animal-care.ts:256-282` (PHH-3). **Running the same diagnostic twice in one day crashes the tick** with `state contains duplicate notice IDs` because the notice id is deterministic with no `uniqueNoticeId` (PHH-1, verified). Skill floors default to pass (`numberArg(input,'operatorSkill',1)`, `src/farmbench/tools/registry/herd-health.ts:67`) and intervals are unenforced, so repeating `vaccinate` four times in a day stacks four records and zeroes disease risk (PHH-4, PHH-6). The FEC result never reaches the drench decision (PHH-7), and the fridge seam exists only if a herd-work session was booked (PHH-8). Finally, no fixed-seed strategy is profitable: seed 1 ends 365 days at **-5,634,594 cents** (`docs/reference/scripted-year-baseline.json`), and the programme only adds costs, so prevention cannot be rewarded with profit (PHH-12, still-open).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| PHH-1 | Critical | NEW | Repeating any one diagnostic kind on the same day emits duplicate notice ids and crashes the next tick |
| PHH-2 | High | NEW | Diagnostic results are inert: no consumer reads `healthProgramme[].result`; preg/lameness/FEC/SCC change nothing downstream |
| PHH-3 | High | NEW | Health-programme vaccination bypasses vaccine efficacy/cold chain, unlike `husbandry_task vaccinate` |
| PHH-5 | Medium | NEW | Programme coverage is cosmetic; `coveragePct` is read only by the status tool, not by disease or sale gates |
| PHH-6 | Medium | NEW | Intervals unenforced: repeat `vaccinate` same-day stacks 4 records via the 5-record cap and zeroes disease risk |
| PHH-4 | Medium | NEW | `operatorSkill` defaults to 1, so skill floors never bind unless the agent volunteers a low value |
| PHH-7 | Medium | NEW | FEC diagnostic result disconnected from `manage_herd_work drench` (caller-supplied `fecEpg`/`daysSinceFec`) |
| PHH-8 | Low | NEW | Fridge cold chain exists only if a herd-work session was booked; no dedicated fridge tool; default power is "on" |
| PHH-11 | Low | NEW | Programme care never stamps the care ledger, so it earns no duty coverage and does not affect neglect/welfare |
| PHH-13 | Low | NEW | Vaccination `expiresDay`/`expiresYearIndex` stored but never checked; multi-year protection leak |
| PHH-9 | Low | NEW | Bare `get_herd_health_status` targets the first herd (often H-001 layer) with no documented default |
| PHH-10 | Low | NEW | Health tools absent from the text-only prompt cheat-sheet `CORE_TOOL_ARGUMENTS` (native schemas fine) |
| PHH-12 | Medium | still-open | No profitability floor; seed 1 loses ~$56k and the health programme is a pure cost with no priced payoff |
| FIX-1 | — | FIXED (verified) | Health tools exposed/state-gated, provider-native schemas expose real args, owner-only night passes, notice dedup elsewhere |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Scheduling](stage-2-scheduling.md)
- [Stage 3 — Diagnostics](stage-3-diagnostics.md)
- [Stage 4 — Vaccination routing](stage-4-vaccination-routing.md)
- [Stage 5 — Cold chain](stage-5-cold-chain.md)
- [Stage 6 — Coverage](stage-6-coverage.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** — a routine intended action crashes the run or aborts a season.
- **High** — a core premise of the strategy is not implemented; the intended edge does nothing functional.
- **Medium** — a mechanic is real but cosmetic, gameable, or gives no economic payoff to the intended behavior.
- **Low** — an observability gap, reachability friction, or advisory-only residual that does not block the loop.
- Status: **NEW** (found in this v3 audit), **still-open** (carried from prior remediation context, unresolved), **FIXED** (verified working in current code).
