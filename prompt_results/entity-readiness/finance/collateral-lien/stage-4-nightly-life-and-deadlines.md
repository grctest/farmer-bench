# Stage 4 — Nightly life and deadlines (collateral/lien)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Covenant check | `src/farmbench/engine/finance/lending-night.ts#covenantsNight` → `#checkLenderCovenants` every night from day 306 | Pass |
| Specific deadline | `COVENANT_CHECK_DAY = 306`; cure window `CURE_WINDOW_DAYS = 7`; `LENDER_CURE_BY_PREFIX` | Pass |
| Non-destructive miss | Waiver fee + spread step-up, then `COVENANT_DEFAULT` with a lender default record; no asset seizure | Pass |
| Marker lifetime | `withCovenantMarker` appends `collateral_sold_without_consent` with no year scope and no clearing path | **Gap (LIEN-B)** |
| Refused-sale marking | Sale handlers write the marker on the *refusal* path (see stage 5) | **Gap (LIEN-A)** |

Findings **LIEN-A** (High) and **LIEN-B** (Medium): a merely attempted sale of pledged collateral permanently records a covenant breach. Fix: mark only on a completed unconsented sale (none should exist because the guard blocks), or clear the marker on payoff/release and year-scope it. Positive regression: a blocked sale leaves no breach marker. Negative regression: repeated blocked attempts do not accumulate waiver fees.
