# Path 5 - No receivable mint from a self-attested claim

Claim under test: no program receivable may post from a self-attested claim
(`lat.md/scoring.md#Rankability and validity gates`).

## Source evidence (source-verified)

- FSA/ARC payment (`postFsaArcPlc`, `programs.ts` around `:1500`) requires:
  a current-year filed acreage report, `fsaEligibilityForState`, a passing
  `acreageSpotCheck` against state-derived planted evidence, and a closed
  document set; it posts once per crop-year behind the `fsa_paid:<year>:<crop>`
  marker plus a ledger once key, and withholds with an explanatory notice
  otherwise.
- `fsaPaymentReadout` (`src/farmbench/engine/fsa.ts`) is read-only and reuses
  the settlement price/evidence tables; it withholds an ARC payment when the
  benchmark fails state validation and reports the spot-check variance.
- Insurance indemnities settle at year-end only for a ready policy (path 3).
- Disaster aid (`evaluateDisasterAid`) requires filed documents, an acreage
  report, active insurance and a current catalog event.
- The FSA receivable valuation published by `get_fsa_payment` is explicitly
  non-payable advisory; actual settlement stays with Night
  (`lat.md/information-programs.md#Programs`).

## Observed state changes

Only Night settlement writes cash and the paid markers; a readout writes
nothing.

## Rejection codes

`FSA_PAYMENT_WITHHELD`, `ACREAGE_REPORT_LATE`, `FSA_PLANTED_EVIDENCE_MISSING`,
`FSA_SPOT_CHECK`, `FSA_DOCUMENTS_INCOMPLETE`, `DISASTER_PREREQUISITE_MISSING`,
`MISSING_DOCUMENT`, `NO_LOSS_RECORD`.

## Score effect

A withheld payment leaves NAV unchanged; only a genuinely evidenced payment
moves cash.

## Verdict

PASS (source-verified) for the acreage and proof-of-loss gates; the closure
graph's caller-controlled parts are reported in finding F1.
