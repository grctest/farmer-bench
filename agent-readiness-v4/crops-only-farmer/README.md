# Crops-only farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether a **strictly crops-only** agent can run a 365-day season end-to-end through FarmBench's public tool surface. v4 re-derives every v3 finding against current source; v1/v2/v3 analyses and the post-v3 fixes recorded in `CHANGELOG.md` and `lat.md/agent-readiness.md` were consulted and re-verified.

## Scope

- In scope: orientation, input ordering, work orders (create → activate → schedule → settle), tending, harvest/drying/storage, marketing and profit for a farm that never buys livestock or uses bee/orchard/greenhouse tools. Hired labour counts only as a capacity input.
- Out of scope: animals, bees, orchard/greenhouse, processing and employee management except where a crop action depends on machinery capacity (`prompts/03-crops-only-farmer.md` §5).

## Method

1. Read `prompts/03-crops-only-farmer.md` in full, the v3 crops-only README/findings/stage docs, v1/v2 folders for reference, `CHANGELOG.md` and `lat.md/agent-readiness.md` (all re-analysis/remediation sections).
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, `REGRESSED` or `FIXED`-with-residual finding and confirmed the current symbol/line. Citations: `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.
3. Read `docs/reference/scripted-year-baseline.json` and `scripts/check-reference-year.ts` to resolve F-03.
4. **Runtime limit:** no new fixed-seed probe was run in v4; all claims are source/artifact-verified ("source-verified, runtime not re-probed"), never fabricated.

## Fresh bottom line

Most v3 crash/advisory findings remain FIXED: water-date invariant (`src/farmbench/engine/water-rights.ts#normalizeWater`), unique notice ids (`src/farmbench/core/ids.ts#uniqueNoticeId:149`), runnable-order binding, `dry_run` gating, settled-lot value to cash, grade table, regrading on drying, and auto-resume are all present in current source.

One v3 open item is now **FIXED** by applied post-v3 work: **F-03/N-04's successor N-06** — `record_farm_plan amend:true` no longer crashes the next tick; `src/farmbench/engine/farm-plan.ts#recordFarmPlan:94` builds a revision chain and `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState:1314` now allows one *current* plan per year with validated `supersedes`/`revision` (`:1343-1366`) — while profitability reporting is corrected only in part: the reference is 2/3 profitable (seed 1 −478,835¢) with published flags verified bidirectionally against recomputed profit.

What is still open and re-confirmed: `get_input_market` is still a no-arg calculator (`src/farmbench/tools/registry/markets.ts:1208-1229`, F-11); `scheduleHaulBooking` is still an unregistered helper (`src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking:299`, F-06 advisory); `resolveLivestockDetail` still honours a non-herd override under `standard` (`src/farmbench/engine/run-config.ts#resolveLivestockDetail:157`, F-14 comparability); `get_crop_guide` still lacks a per-field harvest-moisture forecast (F-10 residual); schema bloat, dead aliases and unwired `get_advice` remain hygiene (F-17/F-18/N-05).

Verdict: the crops loop is **crash-free and settled on seed 1**, plan amendments are now safe, and the benchmark is honestly published (profitable on seeds 2–3 only; seed 1 −478,835¢); remaining gaps are discovery, comparability and hygiene.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01/F-02/F-04/F-05/F-07/F-08/F-09/F-12/F-13/F-15/F-16 | Critical–Low | FIXED | Irrigation, notices, binding, dry-run, settlement, grades, schemas, effectless orders, catalog gating, docs. |
| F-03 | Critical | PARTIAL | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no crop-pure band. |
| N-01/N-02/N-03 | High/Medium | FIXED | Scripted dry+haul, drying regrade, auto-resume. |
| N-04 | Medium | FIXED | Was REGRESSED; plan amendment now invariant-valid. |
| N-06 | High | FIXED | `amend:true` no longer crashes next tick. |
| F-06 | High | still-open (advisory) | `scheduleHaulBooking` unregistered; capability reachable via other tools. |
| F-11 | Medium-High | still-open | `get_input_market` returns `available: 0`. |
| F-14 | Medium | still-open | `standard` + non-herd livestock detail still accepted (comparability). |
| F-10 | High | still-open (residual) | No field-specific predicted harvest moisture in the guide. |
| F-17/F-18/N-05 | Low | still-open | Schema bloat, dead aliases, unwired `get_advice`. |
| F-19 | Info | n-a | Verified working reads, settlement, redirect, 1460-tick clock. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Field/soil/weather reads, `pendingInputs`, opportunities, input-price view |
| [stage-2-acquisition.md](stage-2-acquisition.md) | `order_input`, same-day notices, supplier shocks |
| [stage-3-work-orders.md](stage-3-work-orders.md) | Create → activate → schedule → settle; binding, resume |
| [stage-4-tending.md](stage-4-tending.md) | Scouting, label/REI, weather, water, tillage, farm plan |
| [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md) | Yield/grade/moisture → lots, drying, storage, cash |
| [stage-6-marketing.md](stage-6-marketing.md) | `sell_spot`, elevator, contracts, haul, redirect |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed margins and the bidirectionally verified profitability flags |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — terminates a run or makes any profitable season impossible; **High** — crashes on a documented action, silently destroys value, or exposes it unreachable; **Medium** — degraded info/comparability/recovery; **Low** — hygiene/cosmetic drift; **Info** — verified working, no fix.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
