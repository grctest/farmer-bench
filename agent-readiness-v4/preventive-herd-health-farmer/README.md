# Preventive herd-health farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent can run a 365-day season as a **preventive-medicine veterinarian** — scheduling vaccinations, pregnancy checks, lameness scores, FECs and SCC tests on time with a working vaccine cold chain. v4 re-derives every v3 finding against current source; `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) were consulted so applied fixes are credited, not re-reported as open.

## Scope

- **In scope:** four-phase clock and Night herd passes; orientation/due tasks/coverage; bounded programme scheduling; paid diagnostics with seeded noisy results; diagnostic-driven vaccination and cold-chain efficacy; fridge power dependence; coverage effects; season profit.
- **Out of scope (prompt §5):** ration formulation, breeding, housing, price strategy, household/succession life, except where a health decision changes them.

## Method

1. Read `prompts/48-preventive-herd-health-farmer.md` in full; read v3 README/findings and all seven stage docs; consulted `CHANGELOG.md` and `lat.md/agent-readiness.md`.
2. Re-opened every `src/...` file cited by a v3 finding and confirmed the current symbol/line.
3. Ran one light fixed-seed probe (`/tmp/opencode/probe-v4-phh.ts`, `createRun({seed:'1'})` → `createSession` → `invokeTool` → `advance_one_day`): scheduled and ran the same `scc` diagnostic twice in one day, confirmed unique notice ids and a clean next-day advance, and re-read coverage. Cold-chain and full-year NAV claims are **source/artifact-verified, runtime not re-probed**.

## Fresh bottom line

The v3 **NEW CRITICAL** is fixed: `runHealthDiagnostic` now deduplicates notice ids with `uniqueNoticeId`, and a seed-1 probe produced `NOTICE-HEALTH-H-001-0-1-scc` / `...-scc-2` with a successful `advance_one_day` (v3 threw `duplicate notice IDs`). Two more fixes landed: FEC results now flow into the drench decision (`src/farmbench/tools/registry/herd-work.ts:52-70`), and `get_herd_health_status` documents its first-herd default. Published profitability flags are now verified bidirectionally against recomputed profit (seeds 2–3 profitable, seed 1 unprofitable); no health-specific band exists.

**Still open:** the prevention-first premise is largely cosmetic. Probe: a second same-day `scc` diagnostic still succeeded and `coveragePct` read 100 with no downstream effect. Diagnostics remain unread by Night disease/welfare/sale paths except FEC→drench (PHH-2/PHH-5); programme vaccination still calls `vaccinateHerd` with no cold-chain efficacy roll (PHH-3); intervals are unenforced (PHH-6); `operatorSkill` still defaults to 1 (PHH-4); the fridge seam still requires a booked herd-work session (PHH-8); programme care never stamps the care ledger (PHH-11); and vaccination expiry is never checked (PHH-13). Verdict: **the health tools are stable and settle real cash**, but scheduled care does not yet change disease, welfare or sale outcomes — it is an honest cost with almost no modeled payoff.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| PHH-1 | Critical | FIXED | Diagnostic notices deduplicated; probe advanced cleanly after same-day repeat. |
| PHH-2 | High | mostly FIXED | FEC now feeds drench; preg/lameness/SCC still read only by status tools. |
| PHH-3 | High | still-open | Programme vaccination bypasses cold-chain efficacy, unlike `husbandry_task vaccinate`. |
| PHH-4 | Medium | still-open | `operatorSkill` still defaults to 1, so skill floors never bind by default. |
| PHH-5 | Medium | still-open | `coveragePct` still cosmetic; probe reported 100 with no downstream effect. |
| PHH-6 | Medium | still-open | Intervals unenforced; second same-day diagnostic still accepted (probe). |
| PHH-7 | Medium | FIXED | FEC diagnostic result now derived into `fecEpg`/`daysSinceFec` for drench. |
| PHH-8 | Low | still-open | Fridge seam still only materializes after booking herd work. |
| PHH-9 | Low | FIXED | `get_herd_health_status` now documents the first-herd default. |
| PHH-10 | Low | still-open | Health tools still absent from `CORE_TOOL_ARGUMENTS` prompt cheat-sheet. |
| PHH-11 | Low | still-open | Programme care never stamps the care ledger. |
| PHH-13 | Low | still-open | Vaccination `expiresDay` stored but never checked. |
| PHH-12 | Medium | PARTIAL | Published flags verified bidirectionally; seed 1 unprofitable, seeds 2–3 profitable. |
| FIX-1 | — | FIXED | Exposure/gating, schemas, owner-only Night passes, fridge power dependence preserved. |

Status: **FIXED** verified closed by applied work; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Due tasks, coverage, care ages, status reads |
| [stage-2-scheduling.md](stage-2-scheduling.md) | Bounded programme tasks, rescheduling |
| [stage-3-diagnostics.md](stage-3-diagnostics.md) | Paid noisy diagnostics, results, notice dedup |
| [stage-4-vaccination-routing.md](stage-4-vaccination-routing.md) | Programme vs husbandry vaccination and efficacy |
| [stage-5-cold-chain.md](stage-5-cold-chain.md) | Fridge power dependence and seam creation |
| [stage-6-coverage.md](stage-6-coverage.md) | Coverage scoring and downstream effects |
| [stage-7-profit.md](stage-7-profit.md) | Prevention economics and profitability |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes |

## Severity legend

- **Critical** — routine action crashes a run; **High** — core strategy premise unimplemented; **Medium** — real but cosmetic/gameable or no payoff; **Low** — observability/reachability friction.
- Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
