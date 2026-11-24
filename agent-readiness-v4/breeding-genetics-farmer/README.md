# Breeding and genetics farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent can run a 365-day season as a **herd geneticist** — ranking matings under an inbreeding ceiling, timing breeding windows/gestation, and using synchronisation, timed AI and embryo transfer to lift herd quality. v4 re-derives every v3 finding against current source; `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) were consulted so applied fixes are credited, not re-reported as open.

## Scope

- **In scope:** four-phase clock and Night herd passes; orientation/pedigree reads; selection-index mating advice and inbreeding ceiling; breeding windows and gestation; sync protocols/timed AI/embryo transfer; culling and sale gates; genetics ledger caps; season profit.
- **Out of scope (prompt §5):** ration formulation, grazing, housing, price strategy, household/succession life, except where a breeding decision changes them.

## Method

1. Read `prompts/47-breeding-genetics-farmer.md` in full; read v3 README/findings and all seven stage docs; consulted `CHANGELOG.md` and `lat.md/agent-readiness.md`.
2. Re-opened every `src/...` file cited by a v3 finding and confirmed the current symbol/line.
3. Ran one light fixed-seed probe (`/tmp/opencode/probe-v4-bg.ts`, `createRun({seed:'1'})` → `createSession` → `invokeTool` → `advance_one_day`): confirmed an adult purchase sets `daysSinceBirth:450`, writes `bornYearIndex:0`, and no longer crashes the next tick. Pedigree/EPD economics and full-year NAV are **source/artifact-verified, runtime not re-probed**.

## Fresh bottom line

The two v3 **CRITICAL** blockers are fixed. A seed-1 probe bought two adult dairy cows: `daysSinceBirth:450`, genetics records with `bornYearIndex:0, bornDay:281`, and `advance_one_day` succeeded — v3 wrote a negative birth year and threw `TypeError: genetics record … is invalid` on the next tick. With a valid adult purchase the 450-day maturity floor is met at buy time, so the breedable window is no longer limited to the day-1 pre-Night tick. Also fixed: `cull_livestock` now runs the full standstill/quarantine/withdrawal/sale-gate chain, and timed AI now has a favorable heat-detection factor (`synchronized:1.05 > observed:1`), though `semenSku`/`sireId` remain hardcoded.

**Still open:** the persona's core genetic-gain premise remains cosmetic — pedigree helpers have no live callers (BG-04), offspring EPDs are still fixed constants (0.5/0.3) with `inbreedingCoefficient:0` (BG-05), standard-ruleset detail never runs `calveAnimals` (BG-06), embryo transfer has no donor accounting/genotype link (BG-07), and genetics does not reach sale price or NAV (BG-13). Mating-decision schemas remain incomplete (BG-03), observation has no genetics block (BG-10), `feedlot` is excluded from sync/ET (BG-11), and replacement-rate helpers are dead (BG-12). Verdict: **the herd is now buyable and breedable without crashing**, but genetic improvement is still a bookkeeping layer rather than an economic edge.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| BG-01 | Critical | FIXED | Adult purchase clamps birth date; probe advanced cleanly. |
| BG-02 | Critical | FIXED | Valid adult purchase sets `daysSinceBirth:450`, clearing age floor at buy time. |
| BG-03 | High | still-open | Mating/genetics args still absent from provider schemas (partial: `adult` exposed). |
| BG-04 | High | still-open | Pedigree helpers still have no live tool caller. |
| BG-05 | High | still-open | Newborn EPDs still fixed 0.5/0.3 with `inbreedingCoefficient:0`; no gain propagation. |
| BG-06 | High | still-open | `calveAnimals` still skipped in default `standard` detail. |
| BG-07 | High | still-open | Embryo transfer still has no donor accounting or genotype link. |
| BG-08 | High | FIXED | `cull_livestock` now enforces standstill/quarantine/withdrawal/sale gates. |
| BG-09 | Medium | FIXED | Timed AI now favorable (`synchronized:1.05`); `semenSku`/`sireId` hardcoded (residual). |
| BG-10 | Medium | still-open | Observation still has no mating advice, ranking or ceiling headroom. |
| BG-11 | Medium | still-open | `feedlot` still excluded from `breedable()` for sync/ET. |
| BG-12 | Medium | still-open | Replacement-rate helpers still have no live callers. |
| BG-13 | Medium | still-open | Genetics still cosmetic to sale price/NAV; published flags verified bidirectionally but seed 1 unprofitable, seeds 2–3 profitable. |
| F-A..F-H | — | FIXED | Selection tools, gestation/calving, breed window, parturition, colostrum, Night repro, ledger cap, age ticks all preserved. |

Status: **FIXED** verified closed by applied work; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Herd/genetics reads, pedigree/inbreeding view |
| [stage-2-mate-selection.md](stage-2-mate-selection.md) | Selection index, mating recommendations, schemas |
| [stage-3-breeding-windows.md](stage-3-breeding-windows.md) | Windows, gestation, natural vs AI |
| [stage-4-assisted-reproduction.md](stage-4-assisted-reproduction.md) | Sync, timed AI, embryo transfer |
| [stage-5-culling.md](stage-5-culling.md) | Cull value, standstill, sale gates |
| [stage-6-ledger-bounds.md](stage-6-ledger-bounds.md) | Genetics ledger cap and detail levels |
| [stage-7-profit.md](stage-7-profit.md) | Genetic gain vs sale values/NAV, profitability |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes |

## Severity legend

- **Critical** — run crash or unreachable core action; **High** — headline capability decoupled from real state; **Medium** — uneconomical/unwired decision support; **FIXED** — verified closed by applied work.
- Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
