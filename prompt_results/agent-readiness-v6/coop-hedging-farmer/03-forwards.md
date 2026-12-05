# 21.3 Forward contracts — sign, HTA price, roll, cancel, force majeure
Header: seed `1` (label only) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Step | Tool/engine | Evidence | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| Sign | `sign_marketing_contract` markets.ts:388 | engine-priced: premium `FORWARD_PREMIUM_BPS=450` (marketing-contracts.ts:134, applied :394), `signForwardContract:403`; caller price terms not trusted (lat crops.md:133 pattern) | source-verified | ✓ |
| Price HTA | `price_hta` markets.ts:522 | HTA rail in contract family | source-verified (registration) | ✓ |
| Night settle | `settleDueForwardContracts:780` | caller `market-system.ts:427` (in `createMarketSystem:303`, standard systems systems.ts:196); deferred-pay due filter phase evening (:790-800); shortfall penalty `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT=15` (:136, applied :1223); buyer default haircut `BUYER_DEFAULT_HAIRCUT_PCT=0.5` (:147) on receivable (:807-822), then `settleDueCollections:970` | source-verified | ✓ live Night caller, exactly-once by contract state |
| Roll | `roll_forward_contract` advanced-systems.ts:1026 → `contractRollOutcome:1430` | fee band CONTRACT_FEE_BANDS.htaRoll; in-band caller fee honored, out-of-band → published fee + `ignoredFeeOverride:true` (:1458-1478) | source-verified | **Historical F21-01 verified fixed** |
| Cancel | `cancel_forward_contract` advanced-systems.ts:1325 → `contractCancelOutcome:1496` | buyback spot+15c adder (:1534-1537); out-of-band cancel fee ignored+flagged (:1528-1532) | source-verified | **Historical F21-02 verified fixed** |
| Force majeure | `claim_force_majeure` advanced-systems.ts:1470 | evidence from validated weather record filed via compliance tool (compliance.ts:787: caller ticks ignored, derived from field state) | source-verified | ✓ caller labels rejected |

Delivery/unit matching at settlement uses grain-handling catalog passed to settleDue (market-system:427). **Verdict: Pass.**
