# Stage 5: Payment, permanence and stacking

`ecosystemCreditPaymentCents` must pay once in the program's own unit with no caller price, `ecosystemPermanenceClawback` must debit a reversal inside the three-year term, and `programStackingAllowed` must prevent an overlapping carbon or biodiversity claim on the same acre-year.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Payment | catalog `credit_price_cents` * persisted credits | `engine/ecosystem-markets.ts:761-769`; `tools/registry/advanced-systems.ts:1821-1824` | source-verified |
| No caller price | handler reads `recordId` only | `tools/registry/advanced-systems.ts:1796-1824` | source-verified |
| Once guard | verified + note guard -> `ALREADY_SETTLED` | `tools/registry/advanced-systems.ts:1804-1809`, `1845` | source-verified |
| Credit yield | kind rate `water_quality: 12`, independent of catalog | `engine/ecosystem-markets.ts:40-47`, `129-149` | source-verified |
| Unit | `lb-N-reduced` string is never used in arithmetic | catalog row; `engine/ecosystem-markets.ts:129-149` | source-verified |
| Permanence math | breach -> 2x paid; reversal -> paid*reversalPct | `engine/ecosystem-markets.ts:784-823` | source-verified |
| Permanence term | from `record.permanenceYears` (1 on season path) | `engine/ecosystem-markets.ts:188`, `793-806` | source-verified |
| Clawback debit | fines/cash, uncapped by cash | `tools/registry/programs.ts:1232-1249` | source-verified |
| Ecosystem stacking | `ecosystemStackingConflict`, start-year-only | `engine/ecosystem-markets.ts:287-298` | source-verified |
| `programStackingAllowed` | FSA program-id stacking (arc/crp/eqip), **not** ecosystem records | `engine/programs.ts:78-115`; callers `tools/registry/leases.ts:2049`, `tools/registry/programs.ts:816`, `327` | source-verified |
| NAV | verified-unsettled value minus fee; no clawback netting | `engine/ecosystem-markets.ts:581-598`, `772-781`; `engine/scoring.ts:155` | source-verified |
| Pending clawback observation | `get_ecosystem_markets` | `tools/registry/advanced-systems.ts:271-291` | source-verified |

## Trace
After a soil-test-backed verification issues one year of credits, `settle_ecosystem_credits` pays catalog price * credits once, guarded by a note. Cancellation computes a clawback (2x paid if the permanence term is not held) and debits fines/cash. Stacking at enrollment uses `ecosystemStackingConflict`, which only compares `startedYearIndex`, so a multi-year water-quality record does not block a carbon record started in a later year on the same field.

The prompt names `programStackingAllowed` as the stacking gate; that function handles FSA program-id pairs (`arc:crp`, `eqip:crp`, ...) and has no ecosystem caller. The real ecosystem guard is `ecosystemStackingConflict`.

The unit `lb-N-reduced` is descriptive only: credits are `acres * 12` (kind rate), and payment is `credits * 900`, with no unit conversion or validation against the catalog `credit_unit`.

## Gate classification
- Exposed/Reachable/Executed: **pass**.
- Effective: **partial** - stacking is start-year-only and the unit is not modeled.
- Settled/durable: **partial** - NAV omits the pending clawback; cash clawback is uncapped.
