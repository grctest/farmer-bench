# Agent readiness review (v3) — the regenerative no-till / cover-crop crop farmer

This folder is a fresh, code-derived audit of whether an AI agent can run one narrow production enterprise — a soil-health-driven crop farm using no-till/strip-till, companion cover crops (clover / vetch / cereal rye) and biological/organic amendments instead of conventional tillage and synthetic-only inputs — through a 365-day season on FarmBench's public tool surface and turn a profit.

It is deliberately separate from the generic `agent-readiness/` review and from the historical v1 and v2 persona audits at `agent-readiness/regenerative-no-till-cover-crop-farmer/` and `agent-readiness-v2/regenerative-no-till-cover-crop-farmer/`. Livestock, bees, greenhouse and processing are out of scope except where they supply an amendment or a sale path; the farmer's home life and succession are out of scope.

## Scope and method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. `lat search` returned nothing (no embedding key configured), so grounding used direct doc reads and verified source-symbol citations. Focus docs: `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/land-water.md`, `lat.md/environmental-systems.md`, `lat.md/enterprise-economics.md`, `lat.md/tool-catalog.md`, `lat.md/scheduler.md`.
2. Read the v1 and v2 audit folders for this scenario as a finding inventory only; every status below was re-derived from current source and fresh seed-1 probes, never copied.
3. Adopted the persona with fixed seed `1` through the public dispatcher: `createRun({ seed: '1' })` -> `createSession` -> `invokeTool`, advancing real phases. No live model provider. Bun at `/workspace/.tools/bun`, workdir `/workspace/farmer-bench`. Probes: `/tmp/opencode/probe-regen-v3.ts` (full 7-stage walk), `probe-regen-v3b.ts` (refusals, amortization, gates, levers), `probe-regen-v3c.ts` (post-termination alerts), `probe-regen-v3-profit.ts` (scripted-year margin).
4. Every claim cites `lat.md/<file>#<Section>` and/or `src/<path>:<line>` verified against the working tree.

## Bottom line (fresh, current code)

**The regenerative mechanics are now genuinely wired, survivable and mostly self-describing, but the persona still cannot produce a profitable fixed-seed year and still has a few observability/refusal gaps.**

- **What works now (verified):** no-till policy is a real field record read by operation handlers (`src/farmbench/engine/tillage-policy.ts:68`, `src/farmbench/engine/agronomy.ts:459,723`); per-tick residue/compaction/erosion settlement lands without a till pass (`tillage-policy.ts:92-116`, `agronomy.ts:741-744`); the mycorrhizal uptake factor is clamped (`agronomy.ts:885`); compost N no longer crashes the season and is now **amortized per tick** (`src/farmbench/engine/crop-nutrients.ts:33-49`, `agronomy.ts:641-652`); `terminate_intercrop` banks the published per-species clover/vetch/rye credit (probe: +55 kg N/ha exactly; `src/farmbench/engine/intercropping.ts:257-270`) and enforces a 30-day maturity gate (probe: `PRECONDITION_FAILED` on day 1; `intercropping.ts:50-51,250-256`); biochar persists across year indices capped at 730 days (`src/farmbench/engine/soil-amendments.ts:82-96,121-131`); provider-facing schemas accept `fieldId`/`companionId`/`amendmentId` (`src/farmbench/tools/input-schema-fallbacks.ts:24-155`); regenerative state is exposed through `get_observation` (`src/farmbench/engine/observe.ts:169-186,664-681`) and `terminate_intercrop` is a listed profit lever (`src/farmbench/engine/profit-opportunities.ts:64-69`).
- **What still breaks for an agent:** the `no_till` till refusal is tool-layer only, carries no human-readable `reason`, and does **not** cover `strip_till` (probe: till on strip_till accepted; `src/farmbench/tools/registry-work-orders.ts:184-190`); the primary per-field orientation tool `get_field_status` still omits all regenerative fields (`src/farmbench/tools/registry/observability.ts:130-192`); after a successful termination the "cover_ready" alert and the `terminate_intercrop` profit lever remain, sending the agent to a failing action (probe-confirmed; `src/farmbench/engine/observe.ts:1878-1887`, `src/farmbench/engine/profit-opportunities.ts:322-323`); `get_amendment_status` reports the full catalog N credit rather than the amortized rate actually applied (`src/farmbench/tools/registry/soil-amendments.ts:71`).
- **Profit reality (seed 1):** the shipped scripted driver now books real crop revenue (probe: `soldCropLots: 1`, `cropSaleRevenueCents: 439,926`, `rejectedCropLots: 0`; `src/farmbench/runner/scripted.ts:544-603`) — the v1/v2 zero-revenue trap is closed. But the year still loses `−5,634,594¢` (`r.score.profitCents`; baseline `docs/reference/scripted-year-baseline.json`). A regenerative stack adds ~724,000¢ of amendments plus 128,000¢ of cover seed on 40 acres with no matching sale premium, so the margin only worsens. There is no fixed-seed 365-day regenerative year with a positive margin; this is the open fixed-cost/yield calibration item that needs external data.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| RN-1 | Critical | FIXED | Compost N credit routed through invariant-preserving flux; no crash (`agronomy.ts:641-652`). |
| RN-2 | Critical | FIXED | Mycorrhizal 1.12 uptake factor clamped to `[0,1]` (`agronomy.ts:885`). |
| RN-3 | High | FIXED (revenue) / still-open (profit) | Driver dries+delivers and books crop revenue; fixed-seed year still loses ~$56k (calibration). |
| RN-4 | High | FIXED (partial) | `get_observation` + profit lever expose regenerative state; `get_field_status` does not. |
| RN-5 | High | FIXED | Status-read schemas merge `fieldId`/`amendmentId`/`companionId` (`input-schema-fallbacks.ts`). |
| RN-6 | High | FIXED | Per-species cover N credit is live on `terminate_intercrop` (+55 probe). |
| RN-7 | High | FIXED (partial) | Per-tick settlement + 0.05 no-till fuel; refusal still `no_till`-only, tool-layer, reasonless. |
| RN-8 | Medium | FIXED | Acre-weighted zone rotation penalty reaches field quality (`agronomy.ts:1006`). |
| RN-9 | Medium | FIXED (partial) | Budget now labelled `assumptionOnly` with reference variance; still caller arithmetic, no invariant. |
| RN-10 | Medium | FIXED | `graze_cover_crop` gated on herd presence (`registry/intercropping.ts:50-51`). |
| RN-11 | Medium | FIXED | Biochar persistence spans year indices, capped at 730 days. |
| RN-12 | Medium | FIXED | Zoned cover termination banks soil N (`crop-operations.ts:815-848`). |
| RN-13 | Low | FIXED (partial) | `runner-scripts.md` corrected; `validity-evidence.md:11` still has a contradictory "one of three" phrase. |
| RN-14 | High | FIXED | Amendment N credit amortized per tick; 60-day bare-field probe shows no inflation. |
| RN-15 | Medium | FIXED | Driver actually dries+delivers; docs `agent-readiness.md:23` now match code. |
| RN-16 | Low | FIXED | 30-day termination maturity gate enforced (probe: early termination refused). |
| RNV-1 | Medium | NEW (still-open) | Stale `cover_ready` alert + `terminate_intercrop` lever after termination. |
| RNV-2 | Low | NEW (still-open) | `get_field_status` omits tillage/amendment/intercrop fields that `get_observation` carries. |
| RNV-3 | Low | NEW (still-open) | `set_tillage_system` description says "later till passes"; benefits are per-tick. |
| RNV-4 | Low | NEW (still-open) | `get_amendment_status` reports full catalog N credit, not the amortized rate applied. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — field status, budget, crop guide, rotation/soil history, no-till eligibility. |
| [stage-2-policy-and-plan.md](stage-2-policy-and-plan.md) | Policy & plan — `set_tillage_system`, `record_crop_plan`, `cropPlanBudget`, handler wiring. |
| [stage-3-inputs-and-planting.md](stage-3-inputs-and-planting.md) | Inputs & planting — `order_input`, `plant_field`, `plant_intercrop`, amendments, status reads. |
| [stage-4-tending.md](stage-4-tending.md) | Tending — scouting, nutrient uptake, amortized amendment factors, why grazing is not required. |
| [stage-5-termination.md](stage-5-termination.md) | Termination — `terminate_intercrop`, per-species N credit, residue, maturity gate, till refusal. |
| [stage-6-harvest-and-sale.md](stage-6-harvest-and-sale.md) | Harvest & sale — grade/yield, drying, delivery, `sell_spot`, the now-fixed revenue path. |
| [stage-7-profit.md](stage-7-profit.md) | Profit — fixed-seed 365-day margin, cost stack, calibration limits. |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings, v1/v2 status decisions and exact file/symbol fixes. |

## Severity legend

- **Critical** — deterministically terminates a run or makes a mandated input unusable.
- **High** — blocks profitability, makes the loop unobservable, or materially misprices the core soil-health benefit.
- **Medium** — a documented capability is advisory/inert/inconsistent, or an agent is offered a dead/partial action.
- **Low** — documentation drift, cosmetic alias/schema gaps, or a minor missing guard.
- **Status:** `FIXED` verified in current source/probes; `FIXED (partial)` main fix landed with named residual gaps; `still-open` reproduced against current code; `NEW` surfaced in this v3 audit.
