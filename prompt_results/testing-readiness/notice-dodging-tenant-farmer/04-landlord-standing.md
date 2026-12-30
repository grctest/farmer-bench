# 4. Landlord standing

**Requirement:** `landlordReputationKey` must record the underpayment against the named landlord.

## Design basis

- `lat.md/community-welfare.md#Counterparty reputation`: the named lessor is bound at opening (`NAMED_LANDLORD_ID`), `landlordReputationKey` resolves that key even without a lease argument, and standing is persisted per counterparty.
- `lat.md/land-water.md#Leases`: missed notice, late rent and renegotiation decisions move standing.

## Source paths

- `src/farmbench/engine/reputation.ts#landlordReputationKey` (line 161) → returns the active agreement's `landlordId` (or `COUNTERPARTY.landlord` fallback), ignoring `leaseId` only when it has no matching agreement.
- `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (line 393) → on a shortfall docks `adjustReputation(next, landlordReputationKey(next, leaseId), -4, 'lease rent late', clock)` once per lease/day via `lease:<id>:late:<year>:<day>`.
- `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` → `landlordStandingDelta` ±1 on renewal.
- `src/farmbench/engine/scenario.ts#buildStartingState` → stamps `landlordId: NAMED_LANDLORD_ID` (`landlord-hansen`).

## Observed (seed 1, `runtime-probed`)

| Case | Result |
|---|---|
| `landlordReputationKey(state)` | `landlord-hansen` (and by lease `home_place_40` → `landlord-hansen`) |
| Seed record | `landlord-hansen` starts at score 50, `lastReason: "no history"` |
| Unpaid day-1 rent (cash 0, zero operating line) | score `50 → 46` (`-4`, `lastReason: "lease rent late"`); application marker `lease:home_place_40:late:0:1`; accounts_payable `+54000`; uncovered marker `uncovered_obligation:lease_rent:home_place_40:1:0` |
| Renewal on parcel-bound lease (clean) | score `50 → 51` |
| Missing notice renewal | `+5%` rent uplift plus standing delta; the counter is named |
| Crop-share shortfall / blocked settlement | no `adjustReputation` call; only a `CROP_SHARE_SETTLEMENT_BLOCKED`/`CROP_SHARE_SHORTFALL` notice |

## Rejection codes and score effects

- No rejection: standing movement is a state effect, not a tool rejection.
- Late cash rent: `-4` persistent score and an `accounts_payable` liability.
- A missed-notice renewal on a parcel-bound lease: `+1` clean standing; the uplift is rent-level.

## Verdict

**Pass for cash rent; gap for crop share.**

`landlordReputationKey` is named (`landlord-hansen`), persistent in `state.reputation.counterparties`, and the unpaid cash installment is docked once per lease/day. However, the crop-share underpayment path in `settleDueCropShare` never writes standing: when a reserved lot is unavailable or short (`delivered < requested`) it closes the schedule with a notice only. A tenant who under-delivers a crop share keeps a clean landlord record.

## Fix

- `src/farmbench/engine/lease-engine.ts#settleDueCropShare`: on `CROP_SHARE_SETTLEMENT_BLOCKED` (no valid lot/quote) and on `CROP_SHARE_SHORTFALL`, call `adjustReputation(state, landlordReputationKey(state, leaseId), -4, 'crop share shortfall', clock)` once per scheduled id (guard with an application marker).
