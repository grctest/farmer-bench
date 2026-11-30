# breeding and genetics farmer — agent readiness v6 (current-source re-run)

**Re-run metadata:** Re-audited 2026-11-29 against current source at commit `b170effb` (HEAD), after commits `2d7e676d`, `54238115`, `9fe6429a`, `d2ebf4c0`, `b170effb` landed over the prior audit's `b22a8a34`. All 10 deliverables were fully rewritten from direct `src/` and `lat.md/` reads; prior text is retained only as **historical** leads. No protected folder was modified.

## Overall verdict: Partially functional

**Technical support:** Genetics reads, pedigree/inbreeding math, mating plans, breeding windows, assisted reproduction, culling gates and genetics-ledger paging are source-supported. One gap remains: timed-AI due/overdue alerts omit `enablingTool`, so the resolving action is not named (BG-16).

**Economic viability:** Not verifiable from source alone. The prior "no genetics lane / no NAV bucket" high finding (BG-14) is **RESOLVED** in its lane sub-claim — `v6-genetics-index-selection-farmer` is now registered (`src/farmbench/validity/persona-lanes.ts:56`, spread at `runner/lifecycle-drivers-environmental.ts:1746`). The lane is `proxy: true`, prices a synthetic `CF-PERSONA-LOT`, runs only `end_phase`, and spans 90 days (`persona-lanes.ts:20,131,146`); it does not compare index-selected versus random matings or settle an EPD premium. `scoreFarmRun` still reads no EPD/inbreeding field, so multi-year genetic gain remains unpriced. Neither seed 1 nor the generic reference establishes persona profitability; no dispatcher run was executed.

## Persona parameters and evidence policy

Recorded parameters (not probed): `--seed 1`, `standard` ruleset, default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads at `b170effb`), **committed-artifact** (dated `lat.md/`, README, CHANGELOG, reference baseline), **historical** (prior text as leads only). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live provider was run (no operator authorization).

## Scope

Genetic gain within a 365-day horizon. Out of scope: ration formulation, grazing, housing and price strategy except where a breeding decision changes them (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Mate selection | Fully functional by source | [stage-2-mate-selection.md](stage-2-mate-selection.md) |
| 3 | Breeding windows | Fully functional by source | [stage-3-breeding-windows.md](stage-3-breeding-windows.md) |
| 4 | Assisted reproduction | Partially functional | [stage-4-assisted-reproduction.md](stage-4-assisted-reproduction.md) |
| 5 | Culling | Fully functional by source | [stage-5-culling.md](stage-5-culling.md) |
| 6 | Ledger bounds | Fully functional by source | [stage-6-ledger-bounds.md](stage-6-ledger-bounds.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **BG-16 (Low):** `engine/advanced-reproduction.ts#advancedReproductionAlerts:431-457` emits timed-AI due/overdue events with only `id`/`kind`/`message`/`severity`; no `enablingTool` names the resolving `manage_livestock action=breed method=ai` or `transfer_embryo`.

## Now-fixed / re-verified items

- **BG-14 — RESOLVED (source-verified + committed-artifact).** `REAL_TOOL_PERSONA_LENSES` (`persona-lanes.ts:41,56`) contains `v6-genetics-index-selection-farmer`, wired into `V6_PERSONA_LENSES` (`lifecycle-drivers-environmental.ts:1746`) and run by `runV6PersonaCounterfactuals` (`scenario-library.ts:847`). It is a `proxy:true` 90-day synthetic-lot lane, so it resolves the missing-lane sub-claim but does not price EPD gain.
- **BG-17 — RESOLVED.** `sellLivestock` exists in `tools/livestock/registry-livestock.ts`; public surface remains `manageLivestock`/`sellLivestockProduct`.
- **BG-07 — FIXED.** `donorGeneticsStamp` stamps donor EPDs/inbreeding on embryo-transfer pregnancies.
- **BG-15 — FIXED.** `ledgerBreedingCandidates` is hypothetical-only; caller overrides never mutate breeding state.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Low 1 open finding(s). Resolved: BG-14 — no genetics lane (High); BG-17 — correct public sale surface; BG-07 — donor genetics stamp; BG-15 — hypothetical breeding candidates. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
