# Findings and fixes — postharvest DON mycotoxin sample-grade farmer (re-run against current source)

Severity-ranked at working tree `b170effb`. A finding is open only if it still reproduces against current source; resolved prior items are in the table at the bottom. Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

**Verdict:** The suspected advisory-only seam is resolved: the grade gate is called at every outlet and field DON composes into the index. 3 open findings (1 high, 1 medium, 1 low) around a profile/temperature mismatch between the authoritative gate and the cash/readout paths.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| H1 | **HIGH** | Spot sale prices with a non-profile index while reporting the profile-aware grade | [source-verified] + [runtime-probed] | `tools/registry/markets-tool-sell-spot.ts:501-507,537,760; engine/drying.ts:803-831` |
| M2 | **MEDIUM** | Lot readout uses a hardcoded 20 C and no catalog profile | [source-verified] + [runtime-probed] | `engine/observe-views.ts:349-386; engine/drying.ts:820-830` |
| L3 | **LOW** | No paired cool-dry-bin counterfactual lens | [source-verified] | `runner/lifecycle-drivers-environmental.ts; docs/reference/scripted-year-baseline.json` |

### H1 — HIGH — Spot sale prices with a non-profile index while reporting the profile-aware grade

`sell_spot` computes `mycotoxinRiskIndex` with `{ donRiskPct }` only (`:501-507`) — it uses `lotBinTemperatureC(lot)` like the gate but omits the catalog profile — and uses `grade: mycotoxinSuspect ? 'sample' : lot.grade` for `settledLotPriceCents` (`:537`). In the same call `effectiveGradeForLot(lot)` (`:518`) supplies the catalog profile from `grain-handling.json`, and that value is only reported as `data.grade` (`:760`). Probe: an oats lot at 18% moisture, 25 C, 40 h has profile-free index 48 (<50, so `mycotoxinSuspect` false and pricing uses `US No. 1`) while `effectiveGradeForLot` = `sample` (profile coefficient ~1.8x). The reported grade and the cash haircut can disagree.

**Fix:** Use `effectiveGradeForLot` (or pass the catalog profile and lot-bin temperature into the index) for both `mycotoxinSuspect` and the `grade` argument of `settledLotPriceCents`, so one grade drives cash and disclosure.

### M2 — MEDIUM — Lot readout uses a hardcoded 20 C and no catalog profile

The grain-lot view computes `mycotoxinRiskIndex(moisturePct, 20, wetHoldingHours, {donRiskPct})` (`observe-views.ts:353-357`) and sets `sampleGradeSuspected` from it (`:383-386`). `effectiveGradeForLot` instead uses `lotBinTemperatureC(lot)` and the catalog profile. The agent can therefore be told a lot is safe while the authoritative sale gate grades it `sample`, delaying the one profitable decision (dry/sell before the clock runs).

**Fix:** Reuse `effectiveGradeForLot` and its exact risk inputs in the observation view; publish both the raw index and the gate grade.

### L3 — LOW — No paired cool-dry-bin counterfactual lens

No `postharvest-don-mycotoxin-sample-grade-farmer` lens is registered in the environmental lifecycle drivers or baseline JSON, so the cash advantage of a cool dry bin versus warm wet holding is unproven at season level.

**Fix:** Add a paired lens on settlement cash comparing cool/dry holding vs warm/wet holding with the same field DON risk.

## Previously reported / suspected — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| Suspected dead/advisory seam: index displayed but never gates a sale | RESOLVED — `effectiveGradeForLot` is called at `markets.ts:742,853`, `registry/market-channels.ts:129`, `registry/logistics.ts:1611` and `registry/markets-tool-sell-spot.ts:518`; `sample` is enforced at each outlet. | [source-verified] |
| Field Fusarium risk persists onto the lot | WORKING — `crop-completion-harvest.ts:879,1099` stamps `donRiskPct` from head-blight disease pressure; `crop-quality.ts:1546-1557` composes it as a floor. | [source-verified] |
| Elevator settlement and NAV agree | WORKING — `elevator.ts:871` `buildSettlementTicket` uses the canonical grade discount table; `scoring.ts:757` `computeNav` prices inventory through NAV haircuts. | [source-verified] |

## Working mechanics (no fix needed)

- `mycotoxinRiskIndex:751-795` is bounded 0..100, uses `wetness*warmth*hours*coefficient`, never lets an aeration equilibrium raise moisture, and composes field DON via `donAdjustedMycotoxinRisk` (`crop-quality.ts:1546`). [runtime-probed]
- `effectiveGradeForLot:803-831` returns `sample` when risk >= `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50`, ignoring any caller-supplied grade label; produce-class crops are exempt.
- Probe: base index at 18%/25 C/40 h = 48; oats profile index ~86 -> `effectiveGradeForLot` = `sample`; dry 15% lot stays 0. [runtime-probed]
- Wet-holding hours and field risk are persisted from harvest (`withWetHoldingClockAtHarvest`), so the index is state-derived rather than a caller claim.
