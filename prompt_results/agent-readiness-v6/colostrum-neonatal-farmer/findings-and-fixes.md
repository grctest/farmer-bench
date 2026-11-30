# Findings and fixes — colostrum-neonatal-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### CN-D

**Severity:** Medium · **Stage:** 2, 7

**Finding (source-verified; re-confirmed against current source).** Both `give_colostrum` (via `manageLivestock action=colostrum`) and the follow-up handler mutate `herd.colostrum.reserveL` and fed/missed counts but post no ledger entry and consume no purchased colostrum-replacer lot (`registry-livestock-followups.ts:838-891`), so the two-day survival intervention has no direct cash trace.

**Current symbol.** `tools/registry/foundation.ts#give_colostrum`; `tools/livestock/registry-livestock-followups.ts#colostrumFollowup`; `engine/livestock-nutrition.ts#giveColostrum`

**Fix (exact symbol).** Post a state-derived per-litre veterinary debit/cash credit or consume a `colostrum-replacer` inventory lot once per feeding and return `costCents`; keep the no-reserve path free.

**Positive regression (proposed).** A fed calf debits the published per-litre cost; a missed window produces no charge.

**Negative regression (proposed).** Herds with no colostrum reserve remain unbilled and survival math unchanged.

### CN-G

**Severity:** Low · **Stage:** 7

**Finding (source-verified; re-confirmed against current source).** No paired timely-vs-missed colostrum counterfactual or profitability floor is published; `V6_PERSONA_LENS_IDS` has no neonatal lens and the reference baseline is dated with seed 1 unprofitable.

**Current symbol.** `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact)

**Fix (exact symbol).** Publish a neonatal lens with surviving weaned-head and NAV deltas on a profitable seed and a reviewed floor.

**Positive regression (proposed).** Timely care shows a positive survival/NAV delta.

**Negative regression (proposed).** Missed care shows non-positive delta and fails closed.

Severity tally (open): Medium 1, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.


Carried from the prior audit (still confirmed closed):
- **CN-A:** `livestock-nutrition.ts#colostrumStatus` uses `COLOSTRUM_WINDOW_DAYS = 2` and `resetColostrumForYear`.
- **CN-B:** `mineralStatus` derives flags from state; `herdStatus` publishes `minerals: mineralStatus(herd, state.clock)`.
- **CN-C:** `assessCopperRisk` and `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` are live.
- **CN-E:** `damSideDystociaRisk`/`herdStatus` publishes a dam-side risk when sire weight is absent.
- **CN-F:** weaned-head accounting feeds sale and NAV.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — colostrum-and-neonatal farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| CN-D | Medium | 2, 7 | Both `give_colostrum` (via `manageLivestock action=colostrum`) and the follow-up handler mutate `herd.colostrum.reserveL` and fed/missed counts but post no ledger entry and consume no purchased colostrum-replacer lot (`registry-livestock-followups.ts:838-891`), so the two-day survival intervention has no direct cash trace. | `tools/registry/foundation.ts#give_colostrum`; `tools/livestock/registry-livestock-followups.ts#colostrumFollowup`; `engine/livestock-nutrition.ts#giveColostrum` | Post a state-derived per-litre veterinary debit/cash credit or consume a `colostrum-replacer` inventory lot once per feeding and return `costCents`; keep the no-reserve path free. | A fed calf debits the published per-litre cost; a missed window produces no charge. | Herds with no colostrum reserve remain unbilled and survival math unchanged. |
| CN-G | Low | 7 | No paired timely-vs-missed colostrum counterfactual or profitability floor is published; `V6_PERSONA_LENS_IDS` has no neonatal lens and the reference baseline is dated with seed 1 unprofitable. | `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Publish a neonatal lens with surviving weaned-head and NAV deltas on a profitable seed and a reviewed floor. | Timely care shows a positive survival/NAV delta. | Missed care shows non-positive delta and fails closed. |

Severity tally: Medium 1, Low 1. Total 2.

## Now fixed / resolved (verified in current source)

- **CN-A:** `livestock-nutrition.ts#colostrumStatus` uses `COLOSTRUM_WINDOW_DAYS = 2` and `resetColostrumForYear`.
- **CN-B:** `mineralStatus` derives flags from state; `herdStatus` publishes `minerals: mineralStatus(herd, state.clock)`.
- **CN-C:** `assessCopperRisk` and `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` are live.
- **CN-E:** `damSideDystociaRisk`/`herdStatus` publishes a dam-side risk when sire weight is absent.
- **CN-F:** weaned-head accounting feeds sale and NAV.
