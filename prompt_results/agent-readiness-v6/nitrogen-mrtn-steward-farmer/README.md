# Nitrogen-MRTN steward farmer — agent readiness v6 (source-only)

A source-only audit of the MRTN/nitrogen-math tech tree through the public tool surface; no runtime success or persona profitability is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — soil tests, credited-rate ordering, fall/wet timing gates, beta uptake, harvest export and manure accounting have live callers; nitrate-credit decay is an uncalled helper and the MRTN read tool publishes a raw band instead of the credited rate the order builder enforces.
- **Economic viability:** Not verifiable — no fixed-seed 365-day fertility-season probe was run; generic reference profitability does not establish this persona.

## Scope

Seven stages of prompt 29 §3; conventional fertilizer economics only, no tillage/pest/irrigation/marketing except where a nutrient decision changes them.

## Method and evidence

- Assigned prompt read in full; non-test `lat.md/` implementation map plus root `README.md`/`CHANGELOG.md` read first; current `src/` re-derived afterwards. Prior audit material was treated as historical leads only.

- No `bun test`, full check chain, CLI invocation, fixed-seed probe, or live model provider was run. Dispatcher/schema runtime success is **not** claimed.

- Audit frame recorded in every artifact: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

## Stage documents
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Guidance | Partially functional | [stage-2-guidance.md](stage-2-guidance.md) |
| 3 | Application | Fully functional | [stage-3-application.md](stage-3-application.md) |
| 4 | Timing | Partially functional | [stage-4-timing.md](stage-4-timing.md) |
| 5 | Uptake and export | Fully functional | [stage-5-uptake-export.md](stage-5-uptake-export.md) |
| 6 | Manure overlap | Fully functional | [stage-6-manure-overlap.md](stage-6-manure-overlap.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V29-01 (Medium)** — Advertised nitrate-credit decay has no production caller (engine/nutrient-timing.ts#nitrateCreditDecay:126)
- **V29-02 (Medium)** — MRTN read tool publishes the raw band, not the credited rate the builder enforces (observe.ts#get_corn_mrtn_n_rate_band:676; nutrient-recommendations.ts#authoritativeCreditedNRecommendation:454; registry-work-orders.ts:1113)
- **V29-03 (Low)** — Credit-band constants are dead metadata (nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_BAND:177; #ALFALFA_NITROGEN_CREDIT_BANDS:214)

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — documents, symbols, evidence classes, limits and unresolved checks.
