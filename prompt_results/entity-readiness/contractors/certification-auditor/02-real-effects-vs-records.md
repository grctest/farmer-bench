# 2. What it actually does versus what it only records

**Stage verdict: PASS (source-verified) — certification changes real sale prices, and suspension blocks a certified outlet.**

A certificate is not a label-only record: `resolveCertificationSale` consumes the persisted `extendedSystems.certifications.applications` state and multiplies the settled unit price by `(1 + premiumPct/100)` once on every crop, forage, specialty, direct, elevator and livestock-product sale outlet. Suspension removes the claim from `activeCertifications`, so the premium disappears and the `food_hub` channel refuses a `local_csa` sale.

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| Certified-sale resolution | `resolveCertificationSale` derives `active` from persisted applications, tests completeness, runs the seeded audit on incomplete claims, and returns `premiumPct` (0 when not certified/suspended/incomplete) | `src/farmbench/engine/certifications.ts#resolveCertificationSale` | source-verified |
| Premium authority | Best active rate per crop via `Math.max`; record requirement applied through `options.requireRecords`; livestock-product and `local_csa` outlet gates | `src/farmbench/engine/certifications.ts#certificationPremiumPct`, `#certificationCoversCrop`, `#certificationOutletMatches` | source-verified |
| Sale outlets (7) | `sell_spot` (markets-tool-sell-spot.ts), `sell_forage` and `send_to_processing` (markets.ts), `sell_direct` (market-channels.ts), `settle_elevator` (logistics.ts), `settle_specialty_contract` (markets-specialty.ts), `sell_product` (registry-livestock-sales.ts) all call `resolveCertificationSale` and apply the returned percentage to the settled price | call sites listed | source-verified |
| Enrolment downstream effect | Debits the per-acre fee through `postLedgerEntry` (`marketing` debit / `cash` credit), persists the application with `certifiedAt`, and affects NAV (`certificationNavCents`) | `certification.ts#apply_certification`; `scoring.ts` | source-verified |
| Suspension downstream effect | `activeCertifications` rejects `suspended`; `sell_direct` fails closed with `CERTIFICATION_REQUIRED` for a channel requiring that program; NAV subtracts the fee; a `certification_fraud` violation and 50,000¢ fine are recorded | `certifications.ts#suspendCertification`, `market-channels.ts` channel gate, `scoring.ts:967` | source-verified |
| Record-only path? | No: `certificationPremiumPct` never returns a premium for an uncertified application, and the sale paths multiply the actual per-unit price handed to `sellSpotLot` | `certifications.ts:275-335` | source-verified |
| Observability | `get_certifications` reports status, `recordsComplete`, `lastAudit*`; sale results include `certificationPremiumPct` and a withheld reason; observation exposes `credentials.certifications` | `certification.ts`; `observe-views.ts`; sale handlers | source-verified |
| Ledger/NAV | Premium rides the sale revenue into cash; fee/ fine post once; `computeDetailedNav` adds ±fee | `ledger.ts#postLedgerEntry`; `scoring.ts` | source-verified |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | `sell_*`/`settle_*` tools are provider-visible |
| Reachable | PASS | source-verified | Requires a certified application and a saleable lot; a correct agent can reach it |
| Executed | PASS (source-read) | source-verified | Call sites pass persisted state, never caller labels |
| Effective | PASS | source-verified | Certified premium changes the actual price; suspended claim pays 0 |
| Observable | PASS | source-verified | Premium percentage and withheld reason are returned |
| Settled/durable | PASS | source-verified | Price flows into `sellSpotLot`/ledger cash; state persists across ticks |
| Repeatable/economical | NOT VERIFIED | — | No runtime probe |
