# Stage 4 — Sale guard (warehouse receipt)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Guard refuses pledged lots | `lienSaleGuard` → `lienSaleDecision` → `SALE_REQUIRES_LIEN_RELEASE` | Pass |
| Enabling tool | `lienSaleDecision` adds `pay_off_lien`, then `release_lien` after payoff | Pass |
| Every outlet | 17 non-test call sites, including spot, elevator, direct, specialty, machinery, structures, manure, leases, diversification | Pass |
| Badge agreement | `lienSaleStatusForLot` shares the decision | Pass |
| Forged release | Release requires a persisted payoff artifact; a caller string cannot satisfy `hasLienRelease` | Pass |
| Crop-key fallback | `lienSaleStatusForLot` checks only the exact `lotId`; a pledge recorded under any other key (legacy/alias) is invisible to the guard | **Gap (WR-C)** |

Finding **WR-C** (Low, prompt WR-03): exact-id matching only. Fix: also check the lot's product/crop key and any legacy key when resolving pledge state, and return the same enabling tool. Positive regression: a pledge keyed by the legacy crop id still blocks the lot. Negative regression: an unpledged lot is never blocked.
