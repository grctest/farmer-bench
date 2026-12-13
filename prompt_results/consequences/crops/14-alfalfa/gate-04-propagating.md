# Gate 4 — Propagating (alfalfa)

Verdict: **supported** for the follower rotation credit; **partial** for stand decline.

## Trace tuple

- Public action: terminate the stand or harvest it, then plant a follower.
- Handler: `crop-quality.ts#rotationQualityCreditEligibleSuccessor` (`:633-637`),
  `#refinedRotationQualityFactor` (`:664-669`, +2% after alfalfa), `#rotationPathogenPressure`
  (`:1685`), `field-history.ts` residue/weed carry.
- Engine mutation: follower planting quality factor ×1.02 (legume credit), minus pathogen and
  weed pressure; residue N credit through `soil.ts#coverCropNitrogenCredit` on termination.
- Spread paths verified: stand → fieldHistory → follower quality; stand age → perennial NAV;
  wet/downgraded lot → hay storage neighbours (shared structure) and buyer price.
- Persistence: `fieldHistory` four seasons; lot grade/storage quality.
- Observation/recovery: rotation warning; terminate-and-rotate.
- Buyer/disposal gate: grade discounts.
- Ledger/NAV: sale reduction; storage debit.
- Exact symbols: `rotationQualityCreditEligibleSuccessor`, `refinedRotationQualityFactor`.
- Evidence class: **source-verified**.

## Gap

Stand decline does not propagate as a *thinning*: no population/stand-health field is written by cutting pressure; only the age-quality factor changes (AL-4). The follower credit itself is live.
