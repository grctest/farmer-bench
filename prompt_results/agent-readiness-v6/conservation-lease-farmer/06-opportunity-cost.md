# 06 Opportunity cost — Partially functional

Evidence class: **source-verified** (absence-of-tool claims) + **source-derived** arithmetic.

| Tool/schema | Registration | Handler/helper | Mutation | Night caller | State | Observation | Ledger | file:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `get_land_enterprise_status` bands | order 160 | `publishedLandEnterpriseBands()` | none | n/a | profile constants | rate/restricts/duty/paymentAuthority per kind | none | `land-enterprises.ts:85-107` | Partial — gross band only |
| `get_profit_levers` / lever relevance | profit-levers | `landEnterpriseOpportunityRelevance`: 25 if enrolled, else 30 if any plantable field | none | n/a | fields/enrollments | lever surfaced pre-enrollment | none | `land-enterprises.ts:707-719`, `profit-opportunities.ts:212` (grep) | Partial — relevance, not contribution |
| enrollment payment | order 158 | `round(acres×annualPaymentCentsPerAcre)` (6500 easement / 2500 hunting) | cash posting (stage 02) | n/a | enrollment | status `annualPaymentCents` | debit cash / credit gov_payments|other_income | `land-enterprises.ts:63-82,205-246` | Pass (state-derived price) |

Caller-truth check (**source-verified**): payment, restriction, clawback share, due days all derive from `LAND_ENTERPRISES` constants keyed by `kind`; no handler reads a caller price/acreage-truth beyond the validated `acres` quantity itself. Caller assumptions cannot replace payment truth — the remaining caller-controlled economic input is `acres` (validated >0, ≤field acres; fractional defect F6) and the choice of field/kind.

Gap: no tool/state derivation compares the posted band against foregone crop contribution on the same acres (no expected yield×price−cost view in the land-enterprise surface; `get_profit_levers` publishes existence/relevance, and generic crop-budget tools are outside this seam). The persona's core decision — "enrol acres where payments beat cropping" — is therefore agent-computed from scattered reads, not settled by the enterprise tool. Arithmetic framing only: easement pays a **certain, immediate** 6,500c/acre against an uncertain crop margin that must exceed 6,500c/acre (before the F2 partial-acre gate question) to dominate; hunting at 2,500c/acre imposes no cropping restriction (stage 03), so its opportunity cost is ~0 in-model apart from the day-90 safety duty. No seed/season claim is made.
