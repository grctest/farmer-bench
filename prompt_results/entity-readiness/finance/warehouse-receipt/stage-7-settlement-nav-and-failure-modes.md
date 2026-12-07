# Stage 7 — Settlement, NAV and failure modes

**Stage verdict: partially functional.**

After release, a sale settles cash once and removes the lot once; NAV is lien-agnostic and counts the inventory asset once. Failure modes reject specifically without minting cash. The partial part is that a pledged lot can be consumed by non-sale paths, so the "lot leaves inventory once under the lien" property is not guaranteed.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | Sale outlets (spot, elevator, forward), `computeNav` (`scoring.ts:777`), `assertStateInvariants` (`state/invariants.ts`). |
| Reachable | Standard sale tools; NAV always; invariants every validated tick. |
| Executed | Spot settlement path `markets-tool-sell-spot.ts`; NAV `navCore`; invariants hub. |
| Effective | NAV prices inventory in one bucket with a 0.85 forced-liquidation haircut (`scoring.ts:798-820`); pledged assets carry the same value (lien-agnostic, `lat.md/finance.md:13`). Sale consumes the lot and posts cash through the market path. |
| Observable | Sale response reports revenue/lot; `get_lender_status` and observation report collateral state. |
| Settled | Ledger posting is balanced (`postLedgerEntry`), and the inventory lot is removed on sale. |
| Repeatable | Guard refuses a second sale of a pledged-unreleased lot; released lot sells normally. |

## Failure-mode checks

| Mode | Behaviour | Evidence |
|---|---|---|
| Insufficient cash for payoff | `INSUFFICIENT_FUNDS` + `enablingTool:'borrow_operating_line'`, no state change | `finance-credit.ts:1014-1024` |
| Ineligible lot for pledge | `INELIGIBLE_COLLATERAL` + `enablingTool:'record_warehouse_receipt'` | `finance-credit.ts:777-794` |
| Unknown receipt lot | `UNKNOWN_LOT`, no state change | `finance-credit.ts:1308-1311` |
| Duplicate pledge | `OK`, `alreadyPledged:true`, one funds key | `lender.ts:647-649`, `finance-credit.ts:812-817` |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE`, original state returned | `markets-tool-sell-spot.ts:233-245` |
| Duplicate settlement | General sale path consumes the lot; elevator settlements dedupe by derived ticket id (`tests/collateral-receipt.test.ts:167-208` describes the persisted receipt contract) | `logistics.ts` settlement |

## Assessment

Cash and NAV settle from persisted truth; the sale guard and payoff path are deterministic. The remaining economic hole is consumption of pledged lots outside sale outlets (WR-02), which can remove the collateral without a release. No money-mint was found in the receipt path itself.
