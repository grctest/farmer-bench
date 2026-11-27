# FarmBench individual-entity audit — `flower_enterprise_budget` ("Flower enterprise net margin and settlement")

Standalone, source-first audit of `plan-prompt/finance-08-flower-enterprise-budget.md`. The
audit is read-only against source, tests, catalogs, configuration and `lat.md/`; all writes
are confined to this folder.

## Persona and evidence scope

- Fixed seed: `1` (recorded for any future probe; **no dispatcher probe was run**).
- Ruleset: `standard`; opening: shipped default `createRun` opening; horizon: one 365-day, four-phase season, with a second season read from source for year-boundary reconciliation.
- Evidence classes: **source-verified (S)** current `src/farmbench/**`; **committed-artifact (CA)** `lat.md/*.md`, root `README.md`, `CHANGELOG.md`; **runtime-probed (R)** none; **historical (H)** none used for status.
- Runtime behavior is **not re-probed**; no dispatcher path is claimed to succeed.
- Persona intent (prompt, not source): a bunch enterprise with four graded cuts, a full per-cut cost stack, demand-capped sales, single posting of receivables/cash and a cooler/grading contribution to NAV. **No flower enterprise exists in current source.**

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Not functional** |
| Technical support | **Not functional** — no bunch revenue, no flower cost stack, no per-cut labour/cooler/packaging/cull posting, no flower demand cap, no flower asset in NAV. Generic settlement/ledger/NAV machinery is live but has no flower caller. |
| Economic viability | **Not verifiable (source-only)** and **not demonstrated** — the catalog paper gross (bunches/ac × cents/bunch) does not exist, so no realised margin or fixed-seed flower NAV can be reconciled. |

Findings: **Critical 2 · High 4 · Medium 4 · Low 1** (11 total). See `findings-and-fixes.md`.

| ID | Severity | One-line finding |
|---|---|---|
| FBE-01 | Critical | No flower enterprise exists in `cropEconomicIndicators`; no bunch-basis result can be computed. |
| FBE-02 | Critical | No florist grade rows or cents-per-bunch price; graded bunch revenue is impossible. |
| FBE-03 | High | No flower seed/plug or fertility cost stack; no caller-supplied zero-cost guard. |
| FBE-04 | High | No per-cut labour or cutter hire for flowers; owner labour is unpriced (`ownerLaborCostCents` returns 0). |
| FBE-05 | High | No cooler nights, grading/packing or cull cost for a flower lot. |
| FBE-06 | High | No demand cap or unsold-bunch fallback for florist outlets. |
| FBE-07 | Medium | Margin is not observable in `buildObservation`. |
| FBE-08 | Medium | Single-posting/lien/double-sale guards are generic but unreachable for flowers. |
| FBE-09 | Medium | No cooler/grading asset contributes to NAV. |
| FBE-10 | Medium | No flower-specific rejection codes for cost/price/demand failures. |
| FBE-11 | Low | Design docs contain no flower enterprise text. |

## Stage documents

| Stage | File | Gate bottom line |
|---|---|---|
| 1 | `stage-01-identity-and-discovery-of-enterprise-result.md` | No enterprise, no catalog row |
| 2 | `stage-02-bunch-revenue-by-grade.md` | No bunch price or florist grade |
| 3 | `stage-03-seed-plug-and-fertility-costs.md` | Generic cost helpers live; flower stack absent |
| 4 | `stage-04-per-cut-labour-and-cutter-hire.md` | Generic labour/hire live; no flower cut cost |
| 5 | `stage-05-cooler-grading-packaging-cull-costs.md` | No cooler/grading/packaging/cull posting |
| 6 | `stage-06-demand-capacity-and-unsold-bunches.md` | No flower demand cap or fallback |
| 7 | `stage-07-single-posting-cash-receivables.md` | Generic guards live; no flower sale |
| 8 | `stage-08-nav-and-asset-treatment.md` | Generic NAV live; no flower asset/receivable |
| 9 | `stage-09-observation-and-auditability-of-margin.md` | Margin invisible |
| 10 | `stage-10-failure-modes-and-recovery.md` | Generic guards live; no flower codes |
| 11 | `stage-11-profit-invariants-repeatability.md` | Tick/NAV live; no flower season |

`findings-and-fixes.md` · `verification.md`

## Reading rule

A helper, constant, state field or notice with no flower enterprise caller is **not** an
implemented margin loop. Every material claim is tagged S/CA/R/H, and source wiring never
proves runtime success.
