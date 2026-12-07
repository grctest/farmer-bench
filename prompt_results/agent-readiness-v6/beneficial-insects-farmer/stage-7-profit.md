# Stage 7 - Profit

Compare timely, mistimed, repeated and omitted releases through yield, sale gates, cash, inventory and NAV over the fixed-seed 365-day horizon.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Release and greenhouse tools exist. |
| Reachable | Pass | Cash and a compatible planted crop are the main gates. |
| Executed | Pass | Source paths exist for field and greenhouse release. |
| Effective | Partial | Suppression is bounded and only reaches the dominant guild. |
| Observable/recoverable | Partial | Advisory suppression can be optimistic; expiry recovery is manual. |
| Settled/durable | Pass | Cash posts; releases expire; NAV sees cash but not an input-lot offset. |
| Repeatable/economical | Not established | Costs are per acre, efficacy is 0.25-0.4, and the lot path double-charges. |

## Comparison

- **Timely release:** pays `acres * costCentsPerAcre`, suppresses at most the strongest matching efficacy, and lasts 25-35 days. It can only change quality if the target guild is the settled dominant profile.
- **Mistimed release:** the same cash is spent; if the guild is not present or not dominant, the suppression factor is 1 at settlement and the release expires unused. No refund exists.
- **Repeated release:** capped at six active releases per field. Efficacy does not stack because `beneficialSuppression` takes the strongest, not the product. Repeats refresh persistence but do not increase suppression.
- **Omitted release:** no cost and no suppression; the pest-quality path is unchanged (neutrality verified).
- **Prepaid lot:** if `lotId` is supplied and a matching lot exists, one unit is consumed but the full per-acre cash cost is still posted (IC-61-1).
- **Greenhouse:** the counter adds up to 0.5 disease-factor relief (`0.15` per active release, capped at `0.5`) and expires on the Night recomputation. A broad-spectrum insecticide clears it.

## Result

- **Technical support:** partial. Release, persistence, expiry, greenhouse counter and pest-specific quality plumbing are live.
- **Economic viability:** not established. At 1,800-2,600 cents per acre for a 25-40% suppression of one guild, payback requires a large, timely pest loss; the double charge and optimistic suppression readout make an apparent profit unreliable.
- **Runtime:** not re-probed under seed 42, current ruleset, standard diversified farm, 365 days.
