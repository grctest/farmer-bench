# Stage 4 — Sale or payment resolution

Scope: `resolveCertificationSale` applies the 18% premium only on eligible
outlets, at every eligible outlet, and a caller cannot claim a premium without
the recorded status.

## Outcome

**Implemented and source-verified as a single authority; in-year application is
zero for `organic` by design.** All cash crop/livestock sale handlers resolve
through `resolveCertificationSale`; no handler accepts a caller premium or
certification claim. Because `organic` is never `certified` in year 0, the
premium returned everywhere in-year is 0. When certified (year 3+) the 18% rate
is applied for covered crops, bounded by a cumulative 200-units/acre/year ledger
(CER-02).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tools / actions | `sell_spot` (`markets-tool-sell-spot.ts:388`), `sell_direct` (`market-channels.ts:1280`), `settle_specialty_contract` (`markets-specialty.ts:1906`), `settle_elevator` (`logistics.ts:1998`), `sell_forage` (`markets.ts:1314`), `sell_product` (`markets.ts:2336` and `livestock/registry-livestock-sales.ts:1012`) |
| Registration / availability | all sale tools are provider-visible registry entries with their own phase/domain gating; resolveCertificationSale is an engine helper, not a tool |
| Handler / engine authority | `resolveCertificationSale` (`src/farmbench/engine/certifications.ts:1133`) → `activeCertifications` (`:252`) → `certificationCoversCrop` (`:234`) → `certificationPremiumPct` with `requireRecords: true` (`:275`) |
| Eligibility filters | derived status `certified`; `certificationCoversCrop` (catalog `crop_ids`, `'*'`, or `product_ids`); livestock-product programs only at a processor outlet; `local_csa` matched via `certificationOutletMatches` |
| Engine mutation | may append an audit-outcome marker, suspend a claim, record a `certification_fraud` violation, post a 50,000¢ fine (`settleCertificationFraudFines`), add a premium-withheld notice, and increment `programsState.funds['cert_premium_units:<app>:<year>']` |
| Scheduler / Night caller | `resolveCertificationSale` on the sale path; `auditCertificationsNight` on Night (`lending-night.ts:181`) |
| Persisted state / invariants | `extendedSystems.certifications.applications`, `programsState.applications` markers, `programsState.funds`; `assertCertifications` |
| Observation / alert | sale results return `certificationPremiumPct` when >0, `certificationFraudCaught`, and `premiumWithheldReason` + affected ids + `enablingTool` when withheld; `CERTIFICATION_PREMIUM_WITHHELD` notice |
| Ledger / NAV settlement | the premium enters the posted sale payout (`base * (1 + premiumPct/100)`); the fraud fine debits `fines`, credits `cash`/`accounts_payable` |
| Evidence class | `source-verified` |

## Trace detail

1. **Who is active.** `activeCertifications` keeps only applications whose
   derived `certificationStatus` is `certified`. For `organic` in year 0 this
   list is empty, so `resolveCertificationSale` returns `premiumPct: 0` and does
   not touch state.
2. **Crop/outlet eligibility.** A certified `organic` application pays only on
   `certificationCoversCrop`: its 15 catalog `crop_ids` (corn, corn_early,
   soybean, winter_wheat, oats, sorghum, sunflower, canola, pumpkin, dry_bean,
   barley, potato, sugar_beet, alfalfa, cover_mix) or `'*'`. It has no
   `product_ids`, so it never pays on livestock products. `organic` carries no
   outlet-type restriction; the only catalog channel with
   `requires_certification` is a local/CSA channel targeting `local_csa`, which
   is unaffected.
3. **Record gate.** `resolveCertificationSale` computes the rate with
   `requireRecords: true`, so a certified application without complete records
   receives 0% and a `premiumWithheldReason` naming the incomplete application
   ids. It separately computes `eligiblePremiumPct` so the withheld notice can
   name the rate that was lost.
4. **Audit on the sale path.** For each active application with incomplete
   records, `certificationAuditDecision` resolves one seeded draw per
   application-year (year-coordinate, not day-coordinate, so it cannot be
   re-rolled per sale). A fired draw sets `fraudCaught`, suspends the claim,
   records a `certification_fraud` violation, posts a 50,000¢ fine and zeroes
   the premium for the sale. A skipped draw leaves the premium withheld but
   does not suspend.
5. **Premium arithmetic.** `payable = round(base * (1 + premiumPct/100))` in spot
   (via `baseEffectivePrice`), direct, elevator, specialty, forage and livestock
   processor paths. In spot/direct/elevator the advice/standing multipliers are
   applied around the same certified base, so the premium is applied once.
6. **Cumulative cap (CER-02).** For non-livestock sales with a supplied
   `saleUnits`, the code computes
   `capUnits = capApplication.acres * 200` and
   `paidPct = basePaidPct * min(saleUnits, remainingUnits) / saleUnits`, then
   records the consumed units in `programsState.funds`. The most-acreage active
   application is chosen as the cap owner. This is a prorating behavior, not a
   flat premium, and `acres` is caller-selected at enrolment.
7. **Caller-forgery resistance.** None of the sale schemas accepts a
   `certification`, `premiumPct` or premium override; price/premium keys that
   are declared are ignored and echoed in `ignoredArgs` (elevator) or omitted.
   The only way to obtain a nonzero premium is a persisted certified application
   whose records are complete.
8. **`organic` in a 365-day run.** Because no active application exists in year
   0, every outlet returns `premiumPct = 0`. An agent cannot manufacture a
   premium by enrolling `organic` or by supplying arguments.

## Lifecycle gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | **Pass** | Sale tools are registered and available; certification args are not exposed for forgery |
| Reachable | **Fail in-year by design** | `organic` cannot be `certified` inside 365 days; no eligible sale exists in-year |
| Executed | **Pass (when certified)** | All cash outlets call the same resolver |
| Effective | **Pass (when certified)** | Premium is applied from persisted status/records, not caller labels |
| Observable / recoverable | **Pass** | Withheld premium returns a reason and enabling tool; in-year there is nothing to withhold |
| Settled / durable | **Pass (when certified)** | Premium rides the posted payout; unit ledger persists |
| Repeatable | **Pass (when certified)** | Cumulative cap prevents chunking from multiplying the premium |

## Findings

- **CER-02 (Medium)** — the premium is prorated by a caller-selected enrolled-acre
  cap (200 units/acre/year), not paid flatly on the certified crop sale.
- **Low (documentation)** — `certificationPremiumPct` carries an unused
  `saleUnits` option and a doc comment that says the premium is paid on the
  claim, not the records; see CER-03.

