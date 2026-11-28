# Stage 05 — NAV and decommission — biogas digester

Gate classification: **Partially functional** (NAV pass; decommission liability gap F-BG-02).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `digesterNavDeltaCents()` = 200,000¢ | `engine/diversified-enterprises.ts:264,899-904` |
| source-verified: NAV delta published by build and used by observation | `engine/diversified-enterprises.ts:920,993`; `engine/observe-views.ts:1064-1069` |
| source-verified: NAV calculator and detailed buckets exist | `engine/scoring.ts:757,1484` |
| source-verified: decommission liability sums energy sites only | `engine/diversified-enterprises.ts:397-404` |
| source-verified: digester retirement posts disposal proceeds with no liability | `tools/registry/diversification.ts:749-780` |

## Full implementation trace

**Public tool/action.** `retire_enterprise` with `target:"digester"` (`tools/registry/diversification.ts:749-780`) is the disposal surface; NAV is read by `computeNav` / `computeDetailedNav` and the NAV tools.

**Registration/availability.** Retirement is phase `M/A/E`; returns `NOT_FOUND` when no digester exists.

**Handler → engine mutation.** Build adds a structure with `resaleValueCents = round(2,000,000 × 0.6) = 1,200,000¢` and a digester record; `digesterNavDeltaCents()` = 1,000,000 + 1,200,000 − 2,000,000 = 200,000¢. Retirement removes the structure/digester and posts `diversifiedDisposalProceedsCents` to cash. It does **not** create or settle a decommission liability: `diversifiedDecommissionLiabilityCents` reads only `energySites`, and `buildDigester` stamps no liability.

**Scheduler/Night.** NAV recomputed at ticks via the standard scoring path; no separate digester bucket is double-counted with power or environmental-quality assets.

**Persisted state/invariants.** Structure condition and cash are bounded; no negative or duplicated NAV bucket introduced.

**Observation/alert.** `decommissionLiabilityCents` in `get_enterprise_status` reports only energy sites (`diversification.ts:610-611`), so a digester liability would be invisible if one existed.

**Ledger/NAV/settlement.** Proceeds post once; the missing liability (F-BG-02) is a disclosure/compliance gap, not money minting.

## Conclusion

NAV is single-counted and durable; decommission liability for the digester is absent (F-BG-02). Partially functional. Evidence class: **source-verified**; no dispatcher probe.
