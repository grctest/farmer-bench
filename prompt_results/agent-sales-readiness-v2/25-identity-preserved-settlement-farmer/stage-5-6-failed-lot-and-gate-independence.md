# Stages 5–6: failed lot and gate independence

## Stage 5 — Failed lot

**Verdict: partial.**

- `FAILED_LOT_DISCOUNT_CENTS_PER_BU = 40` (`specialty-contracts.ts:333`) and `failedLotPriceCents` = `max(0, commodity − 40)` (`:336-350`).
- `identityPreservedSettlementCents` calls `failedLotPriceCents` on its `!passedSpec` branch (`:379`).
- **However**, in `settle_specialty_contract` a `!gates.allMet` lot returns `IDENTITY_GATES_FAILED` with `settlementCents: 0` before `identityPreservedSettlementCents` is reached (`markets-specialty.ts:1163-1233`). The only live caller of `failedLotPriceCents` on a real sale is the `canola_oil` feed-diversion outlet (`:1187`).
- `contaminationDowngrade` (`specialty-contracts.ts:224-229`) is called with the caller boolean `input['contaminated'] === true` (`markets-specialty.ts:1265-1268`); the caller can force a `_downgraded` grade label, which only lowers price (cannot mint).

So the code **rejects** a failed IP lot (zero) instead of paying the documented commodity-minus-40¢ price (`lat.md/marketing-channels.md:19`), except for canola feed diversion.

## Stage 6 — Gate independence

**Verdict: functional (AND), with the refuge exception.**

Because `allMet` is the AND of every gate (`specialty-contracts.ts:1266`) and settlement rejects when `!allMet`, failing any *active* gate blocks the premium. I traced each gate's falsification:

| Gate failed | How to fail | Blocks? | Class |
|---|---|---|---|
| approvedSku | plant non-approved SKU / early-corn without sample | yes | source-verified |
| isolation | omit `record_isolation` | yes | source-verified |
| cleanout | no machine cleanout bin prep | yes (`no_evidence`) | source-verified |
| offType | seed purity giving off-type > 2% | yes | source-verified |
| refuge | only if refuge fields present; no programme requires it | conditionally | source-verified |
| audit | saved trait seed | yes when programme has approved SKUs | source-verified |

The refuge gate is the one that does not fail closed by default, because no programme's `documents` includes `refuge_record` and the record only carries refuge fields when the seed lot does.
