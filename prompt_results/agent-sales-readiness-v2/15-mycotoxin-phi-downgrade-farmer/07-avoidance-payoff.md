# Avoidance payoff

## Scope

Compare a compliant harvest and a wet-held harvest under `--seed 1`; the penalty must cost real money.

## Runtime probes (seed 1) — `runtime-probed`

### PHI avoidance (compliant vs inside-interval harvest)

Two otherwise identical 40-acre corn harvests (same seed, same stand, day 250 evening) were sold with `sell_spot`:

| | Compliant (no spray in PHI) | PHI breach (sprayed day 249, harvested day 250) |
|---|---|---|
| Lot grade | US No. 1 (quoted) | `sample` |
| Effective price | 460 c/bu | 391 c/bu |
| Gross revenue | 3,312,000 c | 2,815,200 c |
| Cash delta | +3,303,720 c | +2,808,162 c |
| NAV after sale | 25,613,173 c | 25,118,408 c |
| **Difference** | | **−495,558 c revenue / −494,765 c NAV (≈ $4,955.58 / $4,947.65)** |

### Wet-holding avoidance (dry vs 48-hour wet hold)

Two 1,000 bu corn lots, dry (13%, 20 °C, 0 h) vs wet (20%, 25 °C, 48 h):

| | Dry-held | Wet-held |
|---|---|---|
| `mycotoxinRiskIndex` | 0 | 86.4 |
| Settlement grade | US No. 1 | `sample` |
| Effective price | 460 c/bu | 391 c/bu |
| Paid qty | 1,000 bu | 932.5 bu (6.75% shrink) |
| Drying fee | 0 | 30,000 c |
| Net cash | 458,850 c | 333,757 c |
| **Difference** | | **−125,093 c (≈ $1,250.93)** |

### Avoidance cost of the violation itself

The recorded `spray_label` violation goes into the Night inspection lottery (`inspectionLotteryNight`, `compliance-night.ts:14`) at 10% nightly base probability with `INSPECTION_FINE_CENTS.spray_label = 5,000` (escalating ×1.25 per prior offence). `runDetectionSweep` over 365 nights, 20 planted violations, 10% probability: 7,300 violations → 842 inspected/fined, total 5,512,500 c (observed 12% detection). The per-violation expected fine is ~750 c in addition to the haircut.

## Verdict for this stage

**Payoff is real and sized.**

- Respecting the PHI saves ~$4,950 on a 7,200 bu corn lot (15% of gross).
- Drying or avoiding a wet hold saves ~$1,250 per 1,000 bu (grade + shrink + drying fee).
- The avoidance incentive is economically meaningful relative to the $5,000 inspection fine hazard.

## Caveat

- The lot's pre-sale `valueCents` and NAV are identical for compliant and PHI lots (25,621,440 c), so the penalty is only realized when the lot is sold. An agent that holds grain to year-end still sees the haircut in the forced-liquidation mark if the outlet is exercised, but the holding mark does not reflect it. See F-04.
