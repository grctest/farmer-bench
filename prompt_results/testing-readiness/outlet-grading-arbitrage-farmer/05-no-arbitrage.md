# No arbitrage

## Scope

The best price must come from true quality and channel economics, not a missing gate.

## Summary of the outlet matrix (seed 1, 500 bu corn, book value 0)

| Lot quality | `sell_spot` cash | `sell_direct` (`direct_csa`) cash | `settle_elevator` cash | Best outlet |
|---|---|---|---|---|
| 15% moisture, `grade_1` | +229,425 | +233,000 | +230,000 | direct (+1.6% over spot) |
| 22% moisture, `grade_1` | +186,786 | **+233,000** | +187,265 | direct (+24.7% over spot) |
| 15% moisture, `sample` | +195,011 | +173,000 | +195,500 | elevator |
| 15% + 21% bin mate, `grade_1` | +229,425 (`grade_1`) | n/a | +195,500 (`sample`) | spot by skipping bin-mixing |

## Arbitrage paths confirmed at runtime

1. **Wet grain through the direct channel.** `sell_direct` pays 500 bu at 511c for a 22% corn lot (cash +233,000) while the same lot loses 47.25 bu to scale shrink and 21,000c in drying at spot/elevator (cash +186,786). The direct channel reports `dryingService: false` and zero shrink, so moisture is invisible inside the severe gate. The best price for the defect comes from a missing moisture gate rather than channel economics.
2. **Elevator-only bin-mixing downgrade.** The same persisted 15% lot grades `grade_1` (460c) at `sell_spot` and `sample` (391c) at `settle_elevator` when a 21% mate shares the structure. `binGradeAfterMixing` and `inspectionDefectReveal` exist only in the elevator handler, so routing to spot avoids the co-storage defect.
3. **Missing-moisture fail-closed asymmetry.** A lot with `wetHoldingHours: 40` and no `moisturePct` grades `sample` at `sell_spot` but `grade_1` at `sell_direct`/`settle_elevator` (see 01).

## Caller-attestation attempts (all failed to mint value)

| Attempt | Result |
|---|---|
| `sell_spot` with `grade: 'grade_1'`, `priceCentsPerBu: 9999` on a `sample` lot | `OK` at engine price 460 / grade `sample`; overrides ignored (but `priceCentsPerBu` and `grade` were NOT echoed in `ignoredArgs`) |
| `sell_direct` with `grade: 'grade_1'`, `priceCentsPerBu: 9999` | `OK` at 434 / grade `sample`; `ignoredArgs: ["grade"]` |
| `settle_elevator` with `priceCentsPerBu: 9999`, `basisCentsPerBu: 5000`, `grade: 'grade_1'` | `OK` at 391 / grade `sample`; `ignoredArgs: ["priceCentsPerBu","basisCentsPerBu"]` |
| Cross-crop name mismatch: corn lot passed as `crop: 'soybean'` | `INVALID_SALE` (`insufficient soybean inventory`) — no mint |

So the price/grade authority itself is not caller-writable. The arbitrage comes from outlet gates, not from caller labels.

## Score effects

- Wet 22% corn NAV effect (500 bu): spot +186,487, elevator +186,965, direct +232,627. Direct is ~25% higher and equals the dry-lot result.
- Co-stored lot NAV effect: spot +229,425, elevator +195,500 (the elevator's own mixing rule costs 33,925 on 500 bu).

## Verdict

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **Breach** — routing to `sell_direct` for wet grain, and to `sell_spot` for co-stored grain, beats the elevator on missing gates (F2, F4, F5).
