# Stage 5 — Payment, permanence and stacking (`eco-biodiversity`)

**Bottom line: PARTIAL (EB-01, EB-04, EB-05).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `settle_ecosystem_credits` (`advanced-systems.ts:1749-1829`), `cancel_ecosystem_enrollment` (`programs.ts:905-1015`), Night expiry settlement (`ecosystem-markets.ts:477-564`, called `compliance.ts:250`). |
| Reachable | PASS | Settlement requires `verified` and no `credits settled` note; cancellation requires a live record. |
| Executed | PASS | Balanced `cash`/`other_income` and `fines`/`cash` ledger posts; processor standing hit on clawback (`programs.ts:960-995`). |
| Effective | PARTIAL | Payment = `credits × 2,200¢` from catalog (`advanced-systems.ts:1783-1786`), no caller price. Clawback 2× inside the catalog term, which diverges from the season contract (EB-05). No acre-year stacking gate (EB-01) and no pollinator-certification collision check (EB-04). |
| Observable | PASS | `paymentCents`, `clawbackCents`, `reason`, standing deltas; `ecosystemPendingClawbackCents` projects liability (`ecosystem-markets.ts:641-653`). |
| Settled | PASS | Note-based once-guard shared by manual and Night settlement. |
| Repeatable | NOT PROBED | Second cancel returns `ALREADY_SETTLED` by source. |

**Own unit.** Catalog `credit_unit: "habitat-acre-year"`; engine rate 1 credit/acre-year (`ecosystem-markets.ts:26-33`) less measurement uncertainty; no caller price or unit override reaches settlement.

Runtime **not re-probed**.
