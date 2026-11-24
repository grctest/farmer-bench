# Regenerative no-till / cover-crop farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether a soil-health crop agent — no-till/strip-till, companion covers, biological amendments, no livestock — can run a coherent 365-day season through FarmBench's public tool surface. v4 re-derives every v3 finding against the current tree; v1, v2 and v3 folders were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: the seven stages of `prompts/22-regenerative-no-till-cover-crop-farmer.md` §3 — orientation, policy/plan, inputs/planting, tending, termination, harvest/sale, profit; tillage policy, intercropping, soil amendments, nutrient settlement, observation and the fixed-seed reference economics.
- Out of scope: livestock (including `graze_cover_crop`), bees, greenhouse, processing, home life and succession. Amendment/sale plumbing is followed only where this persona touches it.

## Method

1. Read the prompt in full, the v3 folder (`README.md`, `findings-and-fixes.md`, stage docs), the v1/v2 folders for reference, `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation). `lat search` returned nothing (no LLM key configured), so grounding used direct doc reads and `lat locate`.
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, `REGRESSED` or `FIXED`-with-residual finding and confirmed the current symbol/line. No cited symbol was invented.
3. Follow-up after the intervening commit: re-verified the reference artifact, the bidirectional profitability-flag checks, and every still-open finding against current `src/...`; no still-open finding was closed by the landed change set.
4. **Runtime limit:** no new fixed-seed dispatcher probe was run (bun is available but full-season probes are comparatively expensive). Findings are "source-verified, runtime not re-probed"; no probe result is fabricated. The committed reference artifact and published source are used as artifact evidence.

## Fresh bottom line

The regenerative stack is **wired, survivable and mostly self-describing**, and several v3 gaps have now closed. The headline change is **RN-3**: the published reference year is now 2/3 profitable (seed 1 unprofitable) with published flags verified bidirectionally against recomputed profit (`docs/reference/scripted-year-baseline.json:14-44`, `scripts/check-reference-year.ts:13,40-55`), and the contradictory doc clause at `lat.md/validity-evidence.md:11` is gone — the profit blocker is only **PARTIAL** (seed 1 unprofitable, no persona band) while its doc residual (RN-13/RN-15) is FIXED. The stale `cover_ready` alert and `terminate_intercrop` lever (**RNV-1**) are fixed by `coverTerminationReady` (`src/farmbench/engine/intercropping.ts:408-420`) now gating both the alert (`src/farmbench/engine/observe-alerts.ts:958`) and the lever (`src/farmbench/engine/profit-opportunities.ts:400`). `get_field_status` now at least exposes `tillageSystem` and `compaction` (`src/farmbench/tools/registry/observability.ts:193,232`).

Still open: **RN-7 (High)** — the `no_till` till refusal is tool-layer only, carries no `reason` string, does not cover `strip_till`, and has no engine-level recheck (`src/farmbench/tools/registry-work-orders.ts:191-196`; `src/farmbench/engine/crop-operations.ts:1103`); **RN-9** crop plan/budget remain labelled advisory arithmetic (`src/farmbench/engine/crop-plan.ts:50-52,109-114`); and three Low residuals — **RNV-2** (regenerative keys still missing from `get_field_status`), **RNV-3** (stale `set_tillage_system` description at `src/farmbench/tools/registry/field-work.ts:1198`), **RNV-4** (`get_amendment_status` reports the full catalog N credit, not the amortized per-tick rate at `src/farmbench/tools/registry/soil-amendments.ts:71`). No NEW or REGRESSED defect was found.

Verdict: the loop is end-to-end operable; the benchmark is profitable on seeds 2–3 only (seed 1 −478,835¢), a *regenerative-stack-specific* margin is still unmeasured, and the till-refusal contract remains incomplete and silent.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| RN-1 | Critical | FIXED | Compost N credit routed through invariant-preserving flux; no crash. |
| RN-2 | Critical | FIXED | Mycorrhizal uptake factor clamped. |
| RN-3 | High | PARTIAL (benchmark) / still-open | Seed 1 unprofitable, seeds 2–3 profitable with bidirectional flag checks; no persona-specific regenerative margin. |
| RN-4 | High | FIXED (partial) | Regenerative state in observation/levers; `get_field_status` still partial (RNV-2). |
| RN-5 | High | FIXED | Status-read schemas merge `fieldId`/`amendmentId`/`companionId`. |
| RN-6 | High | FIXED | Per-species cover N credit live on `terminate_intercrop`. |
| RN-7 | High | still-open | Till refusal is `no_till`-only, reasonless, tool-layer, no engine recheck. |
| RN-8 | Medium | FIXED | Zone rotation penalty reaches field quality. |
| RN-9 | Medium | still-open (partial) | `cropPlanBudget` remains assumption-only arithmetic. |
| RN-10 | Medium | FIXED | Grazing gated on herd presence; not required here. |
| RN-11 | Medium | FIXED | Biochar multi-year persistence, capped at 730 days. |
| RN-12 | Medium | FIXED | Zoned cover termination banks soil N. |
| RN-13 | Low | FIXED | Doc drift closed — `lat.md/validity-evidence.md:11` now consistent. |
| RN-14 | High | FIXED | Amendment N amortized per tick (`crop-nutrients.ts:33`, `agronomy.ts:629`). |
| RN-15 | Medium | FIXED | Scripted dry+deliver sale and matching docs now present. |
| RN-16 | Low | FIXED | 30-day termination maturity gate. |
| RNV-1 | Medium | FIXED | Stale cover-ready alert/lever removed via `coverTerminationReady`. |
| RNV-2 | Low | still-open | `get_field_status` omits amendment/intercrop/residue fields. |
| RNV-3 | Low | still-open | `set_tillage_system` description says "later till passes". |
| RNV-4 | Low | still-open | `get_amendment_status` reports lump credit, not amortized rate. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — field status, budget, crop guide, rotation/soil history |
| [stage-2-policy-and-plan.md](stage-2-policy-and-plan.md) | Policy & plan — `set_tillage_system`, `record_crop_plan`, handler wiring |
| [stage-3-inputs-and-planting.md](stage-3-inputs-and-planting.md) | Inputs & planting — seed, covers, amendments, status reads |
| [stage-4-tending.md](stage-4-tending.md) | Tending — scouting, amortized uptake factors, why grazing is not required |
| [stage-5-termination.md](stage-5-termination.md) | Termination — N credit, residue, maturity gate, till refusal |
| [stage-6-harvest-and-sale.md](stage-6-harvest-and-sale.md) | Harvest & sale — grade/yield, delivery, `sell_spot` |
| [stage-7-profit.md](stage-7-profit.md) | Profit — bidirectional flag checks, the seed-1 loss and the persona-specific gap |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — terminates a run or makes a mandated input unusable.
- **High** — blocks profitability, makes the loop unobservable, or misprices the core soil-health benefit.
- **Medium** — a documented capability is advisory/inert or an agent is offered a dead action.
- **Low** — documentation drift, cosmetic schema gaps, or a minor missing guard.
- Status: **FIXED** verified closed in current source/artifacts; **still-open** re-confirmed present; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
- **PARTIAL** = benchmark/partial fix landed with a named residual; treated as still-open for readiness.
