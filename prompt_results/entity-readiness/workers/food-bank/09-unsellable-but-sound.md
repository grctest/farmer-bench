# 09 — Specific duty: unsellable but sound produce

**Scope.** The outlet is for produce that cannot be sold at a grade but remains
sound — not a backdoor premium channel; the standing effect is distinct from
sale price.

**Stage verdict: Partially functional** (source-verified; FB-H2).

## Trace

| Element | Exact source |
|---|---|
| Grade tolerance | `lotConsumptionBlock` → `lotGradeHoldQuarantineBlock` refuses only `UNSOUND_LOT_GRADES`; `grade: 'Sample'` is accepted (committed FB-01 positive fixture) |
| Unsellable route | `resolveDonationLot` prefers the first lot passing `donationOutletDecision` (shared gate) |
| No sale price | `donate` computes no price; product branch never calls `spotQuoteForLot`, `settledLotPriceCents` or `buildSettlementTicket` |
| Distinct standing effect | `commitDonation(...)` grants +8 standing (capped by `donationStandingPoints` and 100); no cash |
| Sale refusal vs donation | Sale authority `settledLotPriceCents` runs `cropQualityRefusal`; donation gate does **not** (FB-H2) — so a DON/severe-moisture lot that a spot buyer refuses on quality is currently accepted by the donation gate |
| Cash/unit authority | `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT = 100` applies only to a cash gift (intake-unit conversion), never to product pricing |

## Evidence matrix

| Claim | Class |
|---|---|
| A `Sample`-grade sound lot donates for standing only | source-verified |
| Donation never builds a settlement ticket or price | source-verified |
| Standing effect is separate from any sale price | source-verified |
| Quality-refused lots are not re-checked at donation | source-verified (FB-H2) |
| Runtime: spot quote vs donation on the same lot | not re-probed |

## Findings

FB-H2 (quality refusal not re-run), FB-L2 (disposal result code).
