# Findings and fixes - diesel

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| D-01 | Medium | A full-tank winter fuel swap destroys litres. | Settle the remaining summer litres as a priced downgrade or refuse the swap until the tank is drawn down. | Positive: no litres vanish without a posting. Negative: a normal refuel is unchanged. |
| D-02 | Medium | A fractional shortfall throws a harness error. | Return a specific domain rejection (`INSUFFICIENT_FUEL`) instead. | Positive: a short refuel is a rejection. Negative: a full refuel succeeds. |
| D-03 | Low | Overfill is silently truncated. | Refuse with a specific code and the remaining capacity. | Positive: the agent sees the bound. Negative: a legal fill is unchanged. |
| D-04 | Low | Burn is priced with the delivery fee and bulk tier in some reads. | Price burn at the machine-level diesel quote, not the delivered retail. | Positive: burn cost excludes delivery. Negative: delivered purchase still includes it. |
| D-06 | Low | Fuel economics are not attributable per enterprise. | Add a per-enterprise fuel report. | Positive: attribution visible. Negative: no score change. |

## Not re-reported (resolved in current source)
Catalog price authority, volume-only tiers, one-time delivery posting with a unique lot and active-only shock expiry are live.
