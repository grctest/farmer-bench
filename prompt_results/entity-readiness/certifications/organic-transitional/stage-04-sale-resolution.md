# Stage 4 — Sale or payment resolution

**Stage verdict: Partially functional.** `resolveCertificationSale` really applies the 9%
premium to the settled price, and a caller cannot supply a premium. But it is resolved at
only 7 settlement sites, several crop-sale outlets (limit fills, forward delivery, co-op
delivery, neighbour sale, negotiated sale) settle through `sellSpotLot` without it
(CER-11); the per-sale acreage proration has no cumulative cap, so repeated/chunked sales
multiply the premium against a single enrollment (CER-10); and the `winter_wheat` eligible
crop is normalized to `wheat` on several paths and never pays (CER-15).

## What the stage must prove

1. `resolveCertificationSale` applies the 9% premium at eligible outlets.
2. Every eligible outlet enforces the same gates.
3. A caller cannot claim a premium without the recorded status.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `src/farmbench/engine/certifications.ts#resolveCertificationSale`, re-exported through `public/engine-finance.ts`; wired into `sell_spot`, `sell_forage`, `sell_product` (livestock), `sell_direct`, `settle_elevator`, `settle_specialty_contract`, `send_to_processing` | source-verified | pass |
| Reachable | Active application with `certificationStatus === 'certified'`, crop in `crop_ids`, outlet options satisfied | source-verified | pass |
| Executed | Each wired handler calls it, then multiplies the engine price by `1 + premium/100` and settles the higher price as a state-derived price | source-verified | pass |
| Effective | `certificationPremiumPct` reads persisted applications/records; the audit can suspend and fine | source-verified | pass |
| Every eligible outlet | Limit fills, forward contract delivery, co-op delivery, neighbour sale, negotiated sale settle without it | source-verified | **fail → CER-11** |
| Caller cannot forge | No sale schema accepts a certification premium; `priceCents` is not the certification rate; `certificationPremiumPct` is engine-computed | source-verified | pass |
| Observable | Premium pct is reported on most wired paths, but applied premium cents and proration basis are missing on most (CER-02); zero is omitted | source-verified | **partial → CER-02** |
| Settled/durable | Premium reaches `sellSpotLot`/specialty posting once per sale; suspension persists across the next tick | source-verified | pass |
| Repeatable | No per-application/year premium budget; each sale re-applies the cap (CER-10) | source-verified | **fail → CER-10** |

## Full trace

1. **Authority.** `src/farmbench/engine/certifications.ts#resolveCertificationSale`
   (lines 1039-1223) takes state, definitions, cropId, seed, clock, optional `saleUnits`,
   optional outlet flags and `recordViolation`.
   - `activeCertifications` keeps applications with derived status `certified` for which
     `certificationCoversCrop` holds (plus livestock/processor and local-CSA outlet rules).
   - `enrolledAcres` is the **maximum** application acres among those claims.
   - `premiumPct` (with `requireRecords: true`) is the best rate among claims with complete
     records; `eligiblePremiumPct` (without records) is used only for the withheld reason.
   - The audit loop suspends/fines every active incomplete claim whose 35% draw fires.
   - `paidPct = fraudCaught ? 0 : premiumPct`; a withheld notice is appended when an
     otherwise-eligible premium is zero.
   *Class: source-verified.*
2. **Rate formula.** `#certificationPremiumPct` (lines 275-334) computes
   `rate = premium_pct × min(1, application.acres / saleUnits)` when `saleUnits` is
   positive, else the full `premium_pct`. It takes the maximum across active claims.
   `saleUnits` is the sale quantity in the lot's own unit (bu, lb, kg, bunches), while
   `application.acres` is acres: the ratio is dimensional and, because it is recomputed per
   sale, carries no year-to-date state. *Class: source-verified.*
3. **Wired outlets (7 handlers).**
   - `src/farmbench/tools/registry/markets-tool-sell-spot.ts` `sell_spot` (resolve at 393;
     premium applied at 691-697; reported at 921-937). Definitions: raw catalog.
   - `src/farmbench/tools/registry/markets.ts` `sell_forage` (resolve 854; applied 866-868;
     reported 894-895). Definitions: `certificationsWithTransitional`.
   - `src/farmbench/tools/registry/markets.ts` `send_to_processing` (resolve 1855; applied
     1867-1869). No `saleUnits` → full premium. Definitions: `certificationsWithTransitional`.
   - `src/farmbench/tools/registry/market-channels.ts` `sell_direct` (resolve 1179;
     channel outlet gate 558-579; applied 1242-1244; reported 1353-1364). Definitions: raw.
   - `src/farmbench/tools/registry/logistics.ts` `settle_elevator` (resolve 1868; applied
     1881-1884; ticket line 1885-1889; reported 2090-2105). Definitions: raw.
   - `src/farmbench/tools/registry/markets-specialty.ts#postSpecialtySettlement`
     (resolve 1761; applied 1776-1779; reported 1782-1785). Definitions: raw.
   - `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
     (resolve 921; applied 1227; reported 1588-1600). Definitions: raw.
   *Class: source-verified.*
4. **Unwired settlement sites.** Every other `sellSpotLot` caller settles without
   `resolveCertificationSale`:
   - `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` (fill at 1785) — a resting
     crop sale at the Night close;
   - `src/farmbench/engine/marketing-contracts.ts` forward/deferred-pay delivery (sale at
     1281);
   - `src/farmbench/tools/registry/community.ts` co-op delivery (732) and neighbour sale
     (1102);
   - `src/farmbench/tools/registry/advanced-systems.ts` negotiated sale (780);
   - `src/farmbench/engine/lease-engine.ts` crop-share delivery (1333) — this one may be
     defensible because the proceeds belong to the landlord;
   - `src/farmbench/tools/registry/markets.ts` finished-good sale helper (251) — not a
     covered crop id.
   None of these runs the audit either, so an incomplete claim can sell there without
   audit risk and never earns the premium. *Class: source-verified.*
5. **Outlet definitions.** `sell_spot`, `sell_direct`, `settle_elevator`, livestock and
   specialty pass the raw catalog. `sell_forage`, `send_to_processing`, `apply_certification`,
   `reinstate_certification` and the Night audit pass `certificationsWithTransitional`.
   With the shipped catalog both are identical because the catalog contains
   `organic_transitional`; without a catalog the engineer fallback is invisible to the raw
   sites (CER-22). *Class: source-verified.*
6. **Caller-forged premium.** The sale schemas reject price aliases through
   `REJECTED_PRICE_ARG_KEYS` and echo ignored price keys; the premium itself is never an
   argument. `sellSpotLot(..., priceIsStateDerived = true)` accepts the handler-computed
   price, but a caller cannot set `certificationPremiumPct`. *Class: source-verified.*
7. **Audit at sale.** The loop in `resolveCertificationSale` (1154-1180) runs the same
   `certificationAuditFires` draw for each active incomplete claim, suspends via
   `suspendCertification`, records a `certification_fraud` violation, and posts the fine.
   Because the draw is seed/day/application addressed, a retry on the same day repeats the
   same outcome; after suspension the claim is no longer active, so it cannot be fined
   twice in the same suspension window. *Class: source-verified.*
8. **Persistence across the sale.** On success the handler keeps `certificationOutcome.state`
   (which can carry a suspension and fine). On a later sale rejection most handlers return
   `preAuditState`, discarding the audit outcome together with the failed sale; the
   committed state is the input state. *Class: source-verified.*
9. **Observation/alert.** `sell_spot`/`sell_direct`/`settle_elevator`/livestock report
   `certificationPremiumPct` only when > 0 and report withheld reason + application ids +
   `enablingTool: log_certification_record` when records are incomplete. `sell_forage`
   additionally reports `certificationProrationBasis`; the others do not (CER-02).
   *Class: source-verified.*
10. **Ledger/NAV.** The premium is embedded in the sale price, so it posts as ordinary
    `crop_sales` credit / `cash` debit through the outlet's ledger entry. It is not a
    separate receivable and there is no clawback ledger key. *Class: source-verified.*

## Findings

- **CER-11 (High):** certification resolution is not shared by every crop-sale settlement.
- **CER-10 (High):** per-sale proration without a cumulative cap; one small enrollment pays
  9% on unlimited chunked volume.
- **CER-15 (Medium):** `winter_wheat` is advertised eligible but normalized away on several
  paths.
- **CER-02 (Medium):** premium disclosure is inconsistent across sale results.
- **CER-22 (Low):** fallback definition drift / raw-catalog call sites.

Fixes and regression scenarios: `findings-and-fixes.md`.
