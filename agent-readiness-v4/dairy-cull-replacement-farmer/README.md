# Dairy-cull and replacement farmer — agentic readiness audit (v4)

## Scope

One narrow strategy over a full 365-day season on the public tool surface: a herd-turnover manager whose edge is the replacement ladder — cull on value, rear or buy replacements, and keep every stall filled with a productive milker. Mate selection, ration formulation, health programmes and milk processing are out of scope except where a turnover decision changes them. Household and succession are out of scope.

This is a **fresh current-state re-analysis**. v3 `dairy-cull-replacement-farmer/` was read in full (README, seven stages, findings-and-fixes), along with `CHANGELOG.md` and `lat.md/agent-readiness.md` (V3 scenario sweep, V3 findings remediation, Post-v2/Final passes) to identify which v3 findings were later applied. Every cited symbol was re-opened in current source; the adult-purchase birth-date fix and processor acceptance gate were re-verified with seed-1 probes.

## Method

1. Read prompt 72 stages and all v3 stage docs; kept v3 stage filenames and re-derived each finding.
2. Verified applied V3 fixes in source: `purchaseBirthDate` clamps the birth date (`src/farmbench/engine/livestock-cohorts.ts:843-852`), so `buy_livestock adult:true` no longer crashes; `processorDeliveryAcceptance` is now called by `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1081-1110`); exported schemas expose the livestock argument vocabulary.
3. Seed-1 probes through `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no provider) confirmed: adult dairy purchase + `end_phase` OK; a fresh feedlot herd processes immediately (`PROC-…`, receivable) while `auction` returns `STANDSTILL_BLOCK {daysRemaining:6}`; `cull_livestock` settles a fresh herd without a certificate; processor output carries `deliveryAcceptance`. Probes are under `/tmp/opencode/v4-probe*.ts`. Long 365-day turnover-vs-hold runs were **not re-executed** in v4; those conclusions are marked source-verified plus the updated published baseline.

## Fresh bottom line

**Now FIXED.** Buying an adult productive replacement is possible: `buy_livestock adult:true` sets `ageDays ≥ 450` (`registry-livestock-sales.ts:1090-1095`) and `purchaseBirthDate` clamps `bornYearIndex ≥ 0`, `bornDay ∈ [1,365]` (`livestock-cohorts.ts:843-852`); a seed-1 adult dairy purchase plus `end_phase` no longer throws. The processor outlet now applies the engine welfare/weight acceptance gate and reports it (`markets.ts:1081-1110,1193-1197`), partly closing DCR-09. Schema discoverability is fixed at the exported-schema level. Calibrated dry-off is wired into the tick (residual legacy callers remain).

**Still open.** Age-less purchases are still newborn cohorts (DCR-02). The arrival standstill is still bypassed by `cull_livestock` and `send_to_processing` and is not surfaced by herd status or observation (DCR-03/04). No dedicated housing read exists, and the cap still only fires with an explicit `housingId` (DCR-05, partially mitigated by new `housing` fields in `get_herd_status`). `replacementRate` remains unwired, auction-only fee/spread mechanics remain, cull value is absent from observation, and turnover is not economically rewarded (the published seed-1 baseline is now −478,835 c rather than −5.6M c).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| DCR-01 | Critical | FIXED | Adult purchase birth date clamped; next phase no longer crashes |
| DCR-02 | Critical | still-open | Age-less purchased stock is still a newborn cohort |
| DCR-03 | High | still-open | Arrival standstill bypassed by `cull_livestock` and `send_to_processing` |
| DCR-04 | High | still-open | Arrival clock still absent from `get_herd_status` / observation |
| DCR-05 | High | still-open (partial) | Housing fields added to herd status; no dedicated read and cap still needs explicit `housingId` |
| DCR-06 | Medium | still-open | `replacementRate` still has no tool/observation consumer |
| DCR-07 | Medium | FIXED (residual legacy callers) | Calibrated dry-off wired in the tick |
| DCR-08 | Medium | still-open | Fees/bid spread only on the auction path |
| DCR-09 | Medium | FIXED (residual capacity) | `processorDeliveryAcceptance` now enforced; 500-head capacity still non-binding |
| DCR-10 | Medium | still-open | Cull value/standstill clock still absent from observation |
| DCR-11 | Medium | still-open (partial) | Two-step cull chain; rejection now names `enablingTool` |
| DCR-12 | High | still-open (improved) | Turnover not rewarded; seed-1 baseline −478,835 c, seeds 2/3 positive |
| DCR-13 | Low | FIXED | Exported schemas now advertise livestock arg vocabulary |
| DCR-14 | Medium | still-open | Processor path still skips movement certificates; receivable unchanged |
| — | — | FIXED | Engine-derived cull pricing, cull-lot minting, alias settlement, livestock-first opportunities |

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Cull signals | [stage-2-cull-signals.md](stage-2-cull-signals.md) |
| 3. Replacement sourcing | [stage-3-replacement-sourcing.md](stage-3-replacement-sourcing.md) |
| 4. Arrival discipline | [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md) |
| 5. Cull outlets | [stage-5-cull-outlets.md](stage-5-cull-outlets.md) |
| 6. Rate pressure | [stage-6-rate-pressure.md](stage-6-rate-pressure.md) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Severity legend

- **Critical** — blocks a season or the core buy-cull-replace loop. **High** — major advertised capability dead or misleading. **Medium** — partial/dead mechanic or hidden state. **Low** — schema/doc drift.
- Status is relative to v3, re-derived against current source: FIXED / still-open / NEW / REGRESSED.
