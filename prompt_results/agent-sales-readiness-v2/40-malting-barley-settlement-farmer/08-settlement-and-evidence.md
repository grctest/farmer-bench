# Stage 8 — Settlement and evidence: does the value land in a fixed-seed year, or is it cosmetic?

## What the docs say

- `lat.md/scoring.md:89-101` (Evidence and counterfactual lanes): twenty-four persona
  lanes run careful-versus-control on fixed seeds, and the committed artifact records a
  paired comparison per published lens. The malting persona is one of the 120 published
  `ENVIRONMENTAL_LENSES` entries.
- `lat.md/scoring.md:9-13` (NAV and outcomes): `scoreFarmRun` scores opening against
  terminal NAV; cash and inventory are both NAV inputs.
- `lat.md/marketing-channels.md:15-21`: specialty settlement posts cash through the ledger.

## What the code actually does

Where the value lands (probe-verified, `07-probe.md`):

- `settle_specialty_contract` posts a balanced `cash` / `crop_sales` entry
  (`markets-specialty.ts#postSpecialtySettlement`, 1741-1904), consumes the lot and marks
  `settledLotIds`. `settle_elevator` posts through `sellSpotLot`.
- There is no receivable and no buyer-standing change on either malting path:
  `postSpecialtySettlement` touches only the ledger, contract record and slot counters;
  `getBuyerStanding` is not written. Value lands in cash and therefore NAV only.
- Probe cash deltas: 60,000 c in spec vs 35,600 c out of spec on 100 bu (24,400 c gap
  including the grade haircut).

Where the committed 365-day evidence does **not** land:

- **The named mechanic scenario never malts barley.**
  `src/farmbench/runner/scripted.ts#SALES_MECHANIC_SPECS.specialty_ip_malting_sale`
  (lines 789-808) sets up a **corn** lot with `specialtyIdentity: {programmeId:
  'identity-preserved'}`, calls `get_malting_n_guidance` with `crop: 'corn'`, then
  `sell_spot`. The committed artifact
  (`docs/reference/scripted-year-baseline.json`, `mechanicScenarios`) records seed `1`,
  outcome `completed`, `targetValueFlowCents: 46000`, tool codes
  `get_malting_n_guidance: OK`, `end_phase: OK`, `end_phase: OK`, `sell_spot: OK`.
  Nothing in that scenario reads `MALTING_PREMIUM_CENTS_PER_BU`,
  `MALTING_FEED_DISCOUNT_CENTS_PER_BU` or `maltingBarleySettlementCents`.
- **The persona lens is a generic corn sale.**
  `src/farmbench/runner/lifecycle-drivers-environmental.ts:1379-1385` registers
  `40-malting-barley-settlement-farmer` through `saleLens(...)` with arm patches
  `{grade:'US No. 1'}` vs `{grade:'sample'}`. `saleLens` (lines 668-716) hard-codes
  `productId: 'corn'`, `unit: 'bu'`, 100 bu and prices `market.corn` at 500 vs 300. The
  committed artifact records seed `3`, metric `cash`, `deltaCents: 28940`, `pass: true`:
  a corn grade/price delta, not a malting settlement.
- The V6 persona registry (`V6_PERSONA_LENSES`, lines 1664-1670) holds a separate 24-lane
  set; the malting entry is not part of it.

## What works / what is broken / fix

- Works: when the malting path is actually exercised, cash and NAV move; the ledger is
  balanced; the lot is consumed.
- Broken: the only committed fixed-seed evidence carrying this persona's name cannot
  detect a malting regression. A future edit that made `maltingBarleySettlementCents`
  return the flat commodity price, or deleted the premium constant, would leave both the
  `specialty_ip_malting_sale` mechanic scenario and the `40-malting-barley-settlement-farmer`
  lens green.
- Fix: rewrite the mechanic scenario to build a barley lot with a `harvestReport`, a signed
  malting contract and filed documents, and settle it through `settle_specialty_contract`
  (and once through `settle_elevator`); rewrite the lens as a malting arm-vs-feed arm on a
  barley lot that reaches `maltingBarleySettlementCents`, or add an explicit
  `maltingSettlementLens` that asserts the 190 c/bu premium-plus-discount spread.
