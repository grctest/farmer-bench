# Broiler entity readiness — index

**Entity:** `broiler` (catalog display name `Broiler`), the single meat-chicken batch.
**Verdict (overall):** **Partially functional**
**Technical-support verdict:** **Partially functional** — the grow-out loop is wired end to end (catalog → buy/hatch → tick gain → ration/weather/health penalties → sale gate → ledger/NAV), but several advertised broiler mechanics are dead or divergent (no age clock on placed chicks, dual and contradictory grading, unwired control zone, management-gated heat intake, no chore dedup).
**Economic viability verdict:** **Not verifiable** — no fixed-seed public-dispatcher probe was authorized, so no runtime success or broiler-specific profitability is claimed. Source-only arithmetic establishes no impossibility of a 63-day finish inside 365 days, but also no proof of profit.

Scope guardrails honored: only the broiler batch and its direct dependencies (facility, vet, buyer, manure outlet) are examined. Runtime was **not re-probed**.

## Scope, seed, method

- Persona seed/ruleset/horizon: **not executed**. Recorded persona for future probing: standard ruleset, opening scenario `default`, horizon 365 days, fixed seed (operator to choose). No seed-1 profitability assumption used.
- Method: source-first. All findings derived from `src/` reads performed before consulting any prior audit folder. `lat.md/` non-test docs, root `README.md`, `CHANGELOG.md` were read for intent only.
- Evidence labels used in every stage doc: `source-verified`, `committed-artifact` (catalog/reference files), `runtime-probed` (none), `historical` (none relied upon).

## Evidence labels — quick key

| Label | Meaning |
|---|---|
| source-verified | Claim re-derived from current `src/` file and symbol at the cited line. |
| committed-artifact | Claim from a checked-in data/reference file (catalog JSON, reference baseline), not a runtime proof. |
| runtime-probed | Requires an authorized fixed-seed dispatcher run; none performed. |
| historical | Prior audit report; never used to establish current status. |

## Stage documents

| Stage | File | Gate result |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Partially functional |
| 2 Housing and siting | `stage-2-housing-siting.md` | Partially functional |
| 3 Ration and nutrition | `stage-3-ration-nutrition.md` | Partially functional |
| 4 Weather and thermal | `stage-4-weather-thermal.md` | Partially functional |
| 5 Health and biosecurity | `stage-5-health-biosecurity.md` | Partially functional |
| 6 Breeding and lifecycle timing | `stage-6-breeding-lifecycle-timing.md` | Partially functional |
| 7 Daily management chores | `stage-7-daily-management-chores.md` | Partially functional |
| 8 Products and quality grading | `stage-8-products-quality-grading.md` | Partially functional |
| 9 When to sell / price by quality | `stage-9-sale-price-by-quality.md` | Partially functional |
| 10 Byproducts and manure | `stage-10-byproducts-manure.md` | Partially functional |
| 11 Death, disposal, disease failure | `stage-11-death-disposal-disease-failure.md` | Partially functional |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional (technical); Not verifiable (economic) |

## Severity counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 4 | BR-01, BR-02, BR-03, BR-04 |
| Medium | 7 | BR-05, BR-06, BR-07, BR-08, BR-09, BR-10, BR-11 |
| Low | 3 | BR-12, BR-13, BR-14 |

## Top issues

1. **BR-03 (High)** — `process_livestock` mints a hardcoded `grade: 'A'` meat-chicken lot; `sellLivestockProduct` prices from that label, while `send_to_processing` grades from live weight/welfare — two outlets, two grader authorities.
2. **BR-02 (High)** — `placeChicks` raises head count but never sets `herd.daysSinceBirth`, so the shipped broiler phase boundary, brooder assessment and age-based cull classification are silently skipped on the primary hatchery path.
3. **BR-04 (High)** — `evaluateRation` requires all three phase SKUs simultaneously and the phase check trusts a caller-supplied `feedLot.phase`; a phase-correct single ration scores incomplete.
4. **BR-01 (High)** — `buyLivestock` enforces no 300-head minimum, and a supplied housing structure bypasses the 2,500 cap; hatched batches are capped at 500 eggs per incubator batch.
5. **BR-09 (Medium)** — the 6.2-mile HPAI control zone constant (`CALIBRATED_DISEASE_RESPONSE.poultryHpai.controlZoneMiles`) has no live caller, and HPAI cannot arise from the natural disease roll; `report_disease` lets a caller declare it without an outbreak.
