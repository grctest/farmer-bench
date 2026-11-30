# Stage 6 — Recovery and year boundary

**Bottom line: NOT VERIFIABLE (source-only audit; SM-03).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed / Reachable / Executed | See stages 1–5 (source-verified). |
| Effective | PARTIAL — soil N rises, no P/K (SM-02); export meter is independent (SM-01). |
| Settled | PASS by source: balanced ledger postings at build, settle, apply and export; guards `ALREADY_BUILT`, `ALREADY_SETTLED`, `ALREADY_APPLIED`, `NO_POWER_EXPORT`, `SALE_REQUIRES_LIEN_RELEASE`. |
| Durable | Source shows persisted markers (`lastSettledYearIndex`, `lastDigestateYearIndex/Day`, `exportCreditSequence`) survive `applyEffects`/Night close; no tick-crossing probe was run. |
| Scoring | `computeNav` includes structures and inventory (`scoring.ts:559-560,662,781`), but `digesterNavDeltaCents()` (`diversified-enterprises.ts:898-905`) is a pure constant that does not equal the scored delta (SM-03). |
| Repeatable | Source shows year-keyed guards allow a second annual settlement; no second-season dispatcher run was authorized. |
| Economical | **Not verifiable** — no fixed-seed 365-day probe; the committed reference is a scripted-driver artifact, not this seam. |

**Source-derived arithmetic (not runtime).** `DIGESTER_CAPITAL_CENTS = 2,000,000`, `DIGESTER_ANNUAL_REVENUE_CENTS = 1,000,000`, resale share 0.6, so `digesterNavDeltaCents() = 200,000¢`. Scoring weights structures at 0.5 (holding basis, `scoring.ts:781`) and prices inventory separately, so the realized holding-basis delta differs; treating the constant as a scoring result is unsupported.

**Evidence labels.** All source lines are **source-verified**; `lat.md/enterprise-economics.md:59-71`, `lat.md/scoring.md:9-27` and `lat.md/crops.md#Nutrients and fertilizer` are **committed-artifact** design context; no **runtime-probed** evidence exists for this seam in this re-run.

Runtime **not re-probed**; technical support and economics reported separately.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **recovery year boundary**, the current source is fully functional at the source-wiring level: `engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG/#applyDigestate`, `engine/waste-system.ts#pollutionRiderPremiumCents`, `engine/market-system.ts#byproductSaleGate`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The entity-level caveat (CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
