# Cow farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent running a **dairy and/or beef cattle-only** enterprise can complete a 365-day season through FarmBench's public tool surface. v4 re-derives every v3 finding against current source; v1/v2/v3 folders, `CHANGELOG.md` and `lat.md/agent-readiness.md` were consulted so applied fixes are credited, not re-reported as open.

## Scope

- In scope: cattle acquisition, breeding/calving/colostrum, feeding/TMR/health, milk and growth, manure/compliance, cattle sale paths, and NAV/cash. Forage, pasture, purchased feed, housing and manure are in scope only where they feed or house cattle.
- Out of scope: crop-sale, poultry, apiary, greenhouse, household and succession tech trees (`prompts/02-cow-farmer.md` §5). Owner fatigue counts only as a labour constraint.

## Method

1. Read `prompts/02-cow-farmer.md` in full; read the v3 cow-farmer README/findings and stage docs, plus v1/v2 folders for reference; read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation, persona sections).
2. Re-opened each `src/...` file cited by a v3 `still-open`, `NEW` or `FIXED`-with-residual finding and confirmed the current symbol/line. Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.
3. Checked `docs/reference/scripted-year-baseline.json` and `scripts/check-reference-year.ts` for the profitability finding.
4. **Runtime limit:** no new fixed-seed probe was run in v4. Claims are source/artifact-verified ("source-verified, runtime not re-probed"); no probe output is invented.

## Fresh bottom line

The core cattle loop remains **reachable and money-correct**: winter-forage settlement, all five `sell_product` aliases, Wood-curve/Class-III/component/SCC pricing, herd-first opportunity ranking, calving/colostrum, processor capacity and withdrawal gates all hold. The v3 **NEW CRITICAL N4** (`adult:true` → negative `bornYearIndex` → next-tick crash) is now **FIXED**: `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843` clamps the birth date and `src/farmbench/tools/livestock/registry-livestock-sales.ts:1200` uses it for every purchased head. Cow attrition and v3 residual processor-fee/standstill gaps were not re-probed; source still shows the gaps.

What remains: several advisory/partial mechanics — processor commission/yardage, arrival standstill and movement certificates still bypassed by `send_to_processing` (`src/farmbench/tools/registry/markets.ts`, F7/F19); MMP's 500-AU threshold unreachable within head caps and absent from observation (`src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD:11`, F17); `dailyMortality` still only in a superseded stub (`src/farmbench/engine/livestock.ts#mortalityCheck:149`, F12); vaccine-fridge efficacy still display-only (`src/farmbench/engine/herd-work.ts#vaccineEfficacy:363`, F13); beef-cow growth curves absent (F6); residue species maps disagree (F20); `replacementRate` dead (F21); a few legacy schema aliases (N5 now FIXED with residual). Benchmark profitability reporting is now honest but the finding is **PARTIAL**: the reference is 2/3 profitable (seed 1 −478,835¢), published flags are verified bidirectionally against recomputed profit, and no dairy-pure profit figure or band exists.

Verdict: cattle are **playable and correctly settled on seed 1**, with one critical crash fixed post-v3; the open items are settlement-completeness and advisory/hygiene gaps, not an unusable loop.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| N4 | Critical | FIXED | Adult purchases use clamped `purchaseBirthDate`; next-tick crash gone. |
| F1/F4/F8/F14/F15/F16/F18 | Critical/High/Medium | FIXED | Winter forage, sale aliases, tool gating, hoof trim, feed phases, grazing, single sale multiplier. |
| F2/F9 | High | FIXED | Fallback schemas now expose the real handler keys; only minor legacy aliases remain. |
| F3 | Critical | mostly FIXED | Bred purchase/calving/colostrum live; colostrum window and second-calving still unproven. |
| F5 | High | mostly FIXED | Wood curve/component/SCC live; hardcoded peak 27 and 305-day dry-off remain. |
| F6 | High | still-open | No beef-cow/dairy-cow growth curves; carcass payout still 14-day receivable. |
| F7/F19 | High/Medium | still-open | Fees/standstill/movement certificates still bypassed by primary sale tool. |
| F10 | High | mostly FIXED | Dairy/calving alerts live; no feed-reserve or housing alert. |
| F11/N1 | High | FIXED | Real cattle levers and livestock-first ranking. |
| F12/F13 | Medium | still-open | Mortality stub; vaccine fridge cosmetic. |
| F17 | Medium | still-open | MMP 500 AU unreachable/unobserved. |
| F20/F21/F22 | Medium | still-open | Residue maps disagree; `replacementRate` dead; `realism_v1` cost not re-benchmarked. |
| N2 | Medium | still-open | Fed-season attrition not isolated (not re-probed). |
| N3 | Low | largely-resolved | Lactation plateaus at dry-off. |
| N5 | Medium | FIXED (residual) | `product`/`quantity`, `grainLotId`, `kind`, `species` now in `COMMON_TOOL_ARG_KEYS`; `lot_id` alias remains. |
| L1/L2/L3 | Low | FIXED | Parlor lead time, robot scale, market-weight aliases. |
| L4 | Low | still-open | `get_herd_health_status` bare call defaults; targeted call still needs `herdId`. |
| L5 | Low | not re-audited | Stale-doc drift, advisory only. |
| Profitability | Medium | PARTIAL | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no dairy band. |

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Acquisition | [stage-2-acquisition.md](stage-2-acquisition.md) |
| 3. Reproduction | [stage-3-reproduction.md](stage-3-reproduction.md) |
| 4. Feeding and health | [stage-4-feeding-and-health.md](stage-4-feeding-and-health.md) |
| 5. Milk and growth | [stage-5-milk-and-growth.md](stage-5-milk-and-growth.md) |
| 6. Manure and compliance | [stage-6-manure-and-compliance.md](stage-6-manure-and-compliance.md) |
| 7. Sale | [stage-7-sale.md](stage-7-sale.md) |
| 8. Profit | [stage-8-profit.md](stage-8-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

Each stage follows **intent (lat.md) → current state (source/artifact) → broken/missing now → exact fix**.

## Severity legend

- **Critical** — blocks a season or the core cattle loop; **High** — advertised capability dead/unusable/misleading; **Medium** — partial/dead mechanics or hidden state; **Low** — schema/doc drift.
- Status: **FIXED** verified closed by applied work; **mostly FIXED** headline fixed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
