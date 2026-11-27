# Findings and fixes — certification-premium farmer

Severity-ranked, source-verified findings for the active certification multiplies sale price while a failed audit must remove it lens. Every cited symbol was opened in current source and its live-caller chain traced across `src/`. No live model provider was used. Runtime claims are labelled as executed probes; committed-artifact claims are labelled as such.

## Verdict

**MOSTLY WORKS — application, status, premium and audit revocation are live across crop, livestock and specialty sale paths; the weaknesses are evidence quality (proxy counterfactual) and deterministic audit observability.**

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Medium** | Lens counterfactual is a synthetic corn premium | 8 |
| F-02 | **Medium** | Failed-audit path is seeded but not deterministically requestable or observable | 6 |
| F-03 | **Low** | Certification status on livestock product sales prices on `cropId:productId` | 5 |
| F-04 | **Info (works)** | Application, premium, revocation and multi-outlet settlement verified | 2, 3, 4, 5, 7 |

---

## F-01 — Medium — Lens counterfactual is a synthetic corn premium

- **Evidence:** `lifecycle-drivers-environmental.ts:1185` uses `marketLens` on `market.corn premium` (560 vs 300); committed artifact seed 3 `deltaCents=13948`.
- **Stage:** 8
- **Fix:** Drive the counterfactual from a real `apply_certification`/`resolveCertificationSale` path and publish the seed-1 delta.

## F-02 — Medium — Failed-audit path is seeded but not deterministically requestable or observable

- **Evidence:** `certificationAuditFires` (`certifications.ts:477`) uses a seeded draw at 35%; `resolveCertificationSale` zeroes the premium on failure (`:970-1000`), but no tool exposes the draw or `suspendedUntil`.
- **Stage:** 6
- **Fix:** Publish a deterministic failing seed scenario and expose audit outcome/suspension fields in `get_certifications`.

## F-03 — Low — Certification status on livestock product sales prices on `cropId:productId`

- **Evidence:** `registry-livestock-sales.ts:716-726` passes `cropId: productId` to `resolveCertificationSale`; coverage relies on `crop_ids:['*']` definitions such as `ORGANIC_TRANSITIONAL_DEFINITION` (`certifications.ts:36`). A crop-scoped definition would not price an animal product.
- **Stage:** 5
- **Fix:** Document the wildcard requirement for livestock claims or pass an explicit product category through the resolver.

## F-04 — Info (works) — Application, premium, revocation and multi-outlet settlement verified

- **Evidence:** `createCertificationApplication:697`, `certificationPremiumPct:223`, `resolveCertificationSale:884`, `suspendCertification:775`, live callers in all five sale handlers; `certification_welfare_sale` committed scenario shows cash +46,000.
- **Stage:** 2, 3, 4, 5, 7
- **Fix:** No change.


## Verified working (no fix required)

All four named symbols are live (`createCertificationApplication`, `certificationPremiumPct`, `resolveCertificationSale`, `ORGANIC_TRANSITIONAL_DEFINITION`). Certification state is observable with enabling tools, the 9% transitional premium is paid through `sell_spot`/`sell_product`/specialty/livestock paths, and a fired audit zeroes the premium and suspends the claim. Caller prices are rejected by the sale handlers.

## Probe method and limits

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases.

**Artifact-backed only (not runtime-probed here).** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` is committed evidence produced by `src/farmbench/runner/scenario-library.ts#runAllLensCounterfactuals`; it is replayed by `bun run reference:check` but was not re-executed by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local snapshot due to mount EIO. The seed-1 year did not apply for certification and no failed audit was dispatcher-observed; the committed lens delta is seed 3 and proxy-based.
