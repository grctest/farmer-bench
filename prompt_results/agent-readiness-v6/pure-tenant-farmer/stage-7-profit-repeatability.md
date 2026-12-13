# Stage 7 - Profit and repeatability

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Check | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Reconciliation | Pass | rent, inputs, labour, crop sales and liabilities settle through one ledger with once keys | rent (`obligations-night.ts:353-461`), sales (`market-sale-paths.ts#settledLotPriceCents`), inputs (`postLedgerEntry`) | - | source-verified |
| Tenant NAV | Pass | only owned land is valued; leased possession is not an asset, while remaining fixed rent is a liability line | `scoring.ts:1524-1534,1541-1565` | - | source-verified |
| NAV double count | Pass | the uncovered rent obligation lives in accounts payable and `contractedLeaseRentCents` treats past-due installments as paid, so the same rent is not counted twice | `scoring.ts:1541-1565`; `obligations-night.ts:294-350` | - | source-verified |
| Renewal cycle | Pass (mechanically) | day-185 renewal rolls the term; a timely notice terminates; renegotiation updates rent | `lease-engine.ts:1586-1710,1940-2020` | - | source-verified |
| Second lease cycle | Partial | a new lease can be created after the first, but terminated leases keep their fields (T-02), so "possession" is never cleanly released |
| Guard paths | Partial | most refusals are specific and non-destructive; the missing settlement tool (T-03) leaves an advisory with no recovery |
| Terminal run | Not verified | no fixed-seed 365-day run |
| Profitability | Not established | no run; T-01/T-02 would overstate tenant profit |

## Assessment

Technically **Partially functional**: production on leased acres, share
settlement, notice/renewal and acreage compliance are solid; rent timing and
lease exit are not.

Economically **not established**. The source shows two ways a tenant can
under-pay rent (T-01) or keep possession after termination (T-02), so any
future profitability result must be read with those defects in mind.
