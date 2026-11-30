# Nitrogen-MRTN steward farmer — agent readiness v6 (source-only re-run)
**Overall verdict: Partially functional. Retention/leaching/runoff helpers are live; MRTN guidance is unreachable at the dispatcher boundary. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` by direct reads. Prior v6 text (commit `b22a8a34`) is **historical** only; every claim below was re-derived from current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` · opening scenario default/base (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified** unless labelled **committed-artifact**/**historical**. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Soil-test, ordering, fertiliser/lime application, uptake/export and (where reachable) manure are source-supported, but the persona's guidance edge is **dead at the public dispatcher**: `get_corn_mrtn_n_rate_band` cannot receive its required `previousCropId` (V29-04, High). Two helper seams and a dead-credit-band seam remain Low/Medium.
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day nutrient-season run; the committed reference year is unprofitable on seeds 1–3 (root README, **committed-artifact**) and does not prove this persona.

## Scope

Seven stages of prompt 29 §3. Tillage, pest control, irrigation hardware and marketing excluded except where a nutrient decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Guidance | Partially functional (core tool unreachable) | [stage-2-guidance.md](stage-2-guidance.md) |
| 3 | Application | Fully functional by source | [stage-3-application.md](stage-3-application.md) |
| 4 | Timing | Partially functional | [stage-4-timing.md](stage-4-timing.md) |
| 5 | Uptake and export | Fully functional by source | [stage-5-uptake-export.md](stage-5-uptake-export.md) |
| 6 | Manure overlap | Not verifiable (reachability-limited) | [stage-6-manure-overlap.md](stage-6-manure-overlap.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V29-04 (High, NEW)** — `get_corn_mrtn_n_rate_band` (`observe.ts:678`) has no declared schema; the generated closed schema (`registry.ts:594-631`) omits `previousCropId`/`previous_crop` (`input-schema-fallbacks.ts`: 0 occurrences), so `validateToolArgs` (`tool-validation.ts:59-68`, called at `dispatcher.ts:1291`) rejects every call that supplies the required arg; calls without it fail the handler guard (`observe.ts:691-700`).
2. **V29-01 (Medium)** — `nitrateCreditDecay` (`nutrient-timing.ts:126`) still has no production caller (whole-tree search: definition only).
3. **V29-02 (Low)** — the MRTN read tool now discloses nitrate and unmodelled credits (`observe.ts:793-847`) but still does not emit the builder's final `rateLbNPerAcre`/`creditKinds` (`registry-work-orders.ts:1113`).

## Now-fixed / re-verified items

- **V29-02 — previously downgraded Medium→Low, re-verified (not newly fixed).** The read tool applies the latest nitrate credit to band bounds and marks manure/legume/OM credits `appliedToBand:false`, `evidenceStatus:'provisional'` (`observe.ts:793-847`). The residual is naming/parity only.
- No prior finding was resolved by source changes between `b22a8a34` and current HEAD.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 4 open findings — V29-04 High; V29-01 Medium; V29-02/03 Low. No closure: do not mark `nitrateCreditDecay` or the credit-band constants as wired.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
