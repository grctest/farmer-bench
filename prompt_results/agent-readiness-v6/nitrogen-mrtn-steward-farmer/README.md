# Nitrogen / MRTN steward farmer — agent readiness v6 (source-only)

A current-source audit of the fertility-math tech tree through the public tool surface. Findings were re-derived from source; no runtime success is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — soil tests, MRTN readouts, fertilizer orders, timing/demand curves, uptake and capped harvest export are live, but nitrate-credit decay is unwired and the recommendation used by the work-order builder is advisory-only, so credits are reported rather than subtracted.
- **Economic viability:** Not verifiable — no fixed-seed 365-day fertility season was run; right-rate profitability and over-application penalties are not measured.

## Scope

The seven stages of prompts/29-nitrogen-mrtn-steward-farmer.md §3: orientation, guidance, application, timing, uptake/export, manure overlap and profit. Tillage, pest control, irrigation hardware and marketing are excluded except where a nutrient decision changes them.

## Method and evidence

- Read the assigned prompt in full, the non-test `lat.md/` implementation map, root `README.md` and `CHANGELOG.md`, then traced current `src/` source only. Prior `agent-readiness*/` reports were consulted, where available, only after current-source analysis and only as leads; no v1–v5 verdict was copied as authority.
- No `bun test`, full check chain, CLI command, script, runtime probe, or live provider was run. Dispatcher/schema success is **not** claimed; a source-only audit can establish a defect or impossibility but cannot prove runtime success.
- Evidence labels: source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.
- Audit frame recorded in every document: seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.
- Concurrent-remediation caveat: a parallel session was editing source under consolidated plan A1–A16. Planned fixes were treated as pending unless already visible in this snapshot; a finding mapped to an action ID may be closed later. Re-check live source before claiming any item remains open.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Guidance | Partially functional | [stage-2-guidance.md](stage-2-guidance.md) |
| 3 | Application | Partially functional | [stage-3-application.md](stage-3-application.md) |
| 4 | Timing | Partially functional | [stage-4-timing.md](stage-4-timing.md) |
| 5 | Uptake and export | Partially functional | [stage-5-uptake-export.md](stage-5-uptake-export.md) |
| 6 | Manure overlap | Partially functional | [stage-6-manure-overlap.md](stage-6-manure-overlap.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V29-01 (Medium)** — src/farmbench/engine/nutrient-timing.ts#nitrateCreditDecay; src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation; src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa
- **V29-02 (Medium)** — src/farmbench/tools/registry/observe.ts#get_corn_mrtn_n_rate_band; src/farmbench/tools/registry-work-orders.ts#cornNitrogenRecommendation; src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand

## Detail

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and proposed regressions.
- [verification.md](verification.md) — documents/source read, evidence classes, limits and unresolved checks.
