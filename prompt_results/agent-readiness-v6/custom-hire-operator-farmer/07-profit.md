# Stage 7 — Profit (365-day service year)

> **Audit configuration.** `rulesetId = realism_v1` · opening scenario `standard` (`CANONICAL_OPENING_ID`) · horizon 365 days / 1,460 ticks · **seed: none executed** in this source-only audit (fixed settings fallback `'1'`). No tests, full check chain, dispatcher probe or live model provider were run.

Persona: the custom-hire operator at the end of one season asking whether the service business repaid machinery, fuel, upkeep, travel, labour, cancellations and late liabilities inside the ancillary caps.

## Gate verdicts

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed / reachable | **Pass** | The service tools exist and are reachable. |
| Executed | **Partial** | Buy-side contractor work executes; sell-side delivery does not. |
| Effective | **Fail** for the sell-side loop | No reachable field effect, no cost posting, caller-attested completion. |
| Observable / recoverable | **Partial** | Notices and reads exist; no post-acceptance delivery view. |
| Settled / durable | **Not verified** | No 365-day run was executed; terminal ledger, NAV and invariants were not produced. |
| Repeatable / economical | **Fail** on neighbour demand; **not verified** for any full year. |

## Separate results

- **Technical support: partial.** Stages 1–2 and the buy side of Stages 3–4 are implemented; the sell-side loop (Stages 4–6) is defective (CH-01…CH-11).
- **Economic result: not viable on neighbour-authored demand (source arithmetic); 365-day profitability not verified.** No fixed-seed run was executed, so no profit number is claimed.

## Source-derived revenue and cost ledger for one season

| Item | Cents | Basis | Evidence class |
| --- | --- | --- | --- |
| Neighbour/co-op offers, gross potential | **+41,500** (8,000 + 13,500 + 20,000) | 3 one-shot farm/coop offers; units × rate (`custom-job-market.ts#publishedCustomJobOffers`, `neighbours.json`) | source-verified |
| Same, after per-call phase caps | ≤ 41,500 | each accept capped by its phase (`cappedAncillaryIncomeCents`) | source-verified |
| Posted-offer custom work (record path) | up to **+4,000,000** | season ceiling; needs harvest work evidence and self-authored offers | source-verified |
| Accepted posted-offer custom work | up to **+4,000,000** | separate ledger, no work evidence, self-authored offers | source-verified |
| Wage-only ancillary | inside the 4,000,000 record ceiling | caller sets `wageCentsPerHour`; 12 owner hours/call | source-verified |
| Opening lease rent | **−108,000** | 22,500 ¢/acre × 40 acres × `STARTING_LEASE_ANNUAL_RENT_FACTOR` 0.12 (`scenario.ts` 88, 555–561; `parcels.json` line 14) | source-verified |
| Machinery wear, fuel, repairs, upkeep | **negative, not bounded here** | opening fleet resale sums to 17,800,000¢; wear/repair/fuel are charged by `machinery-system`, `shop`, `upkeep` | source-verified basis, magnitude not run |
| Contractor crew cost when buying capacity | catalog rate × acres (e.g., combine 3,500¢/acre) | `hire_contractor`, `contractor-capacity.ts#contractorQuotedRateCents` | source-verified |
| Cancellations | 25% of locked cost + contractor −3 | `coop-system.ts#settleBookingForfeiture` | source-verified |
| Late liability | clamped to revenue, but cash-charged twice on the accept path | Stage 5 | source-verified |

## The decisive arithmetic

1. **Serving the neighbours cannot cover the rent.** The entire external sell-side demand pays at most 41,500¢ gross across the year, while the opening lease alone bills 108,000¢. Even with zero machinery, fuel and labour cost, the service business as exposed to neighbours is 66,500¢ short of the rent. This is a source-derived impossibility, not a runtime guess.
2. **Reaching the cap is not selling services.** The 4,000,000¢ ceiling is reachable only by authoring offers through `post_custom_offer` and settling them (`accept_custom_job` without delivery, or `record_ancillary_income` against the operator's own harvest evidence). That is self-dealing income, not custom-hire demand.
3. **The cap is split.** The two settlement paths keep separate season ledgers, so the true bound is ~8,000,000¢, and the accept path ignores the phase accumulator entirely. A run can therefore exceed the published "ancillary is only a buffer" guarantee.
4. **Costs are not settled on the sell side.** `acceptCustomJob` posts no fuel, labour, wear, travel or contractor cost. Its margin is overstated by every real cost the job incurs, while its late path overstates the penalty.
5. **Repeat cycle fails.** After the three neighbour offers are accepted, no new external offer is generated. `acceptedOfferIds` persists for the run, so the same offer can never repeat. A second job cycle exists only by self-authoring offers.

## What would have to be true to profit

- External custom-work demand would need to be at least the fixed cost stack (rent 108,000¢ plus machinery/fuel/labour/upkeep), i.e., roughly 2.6× the current gross even at zero other cost; and
- accepted work would need to post real delivery and real direct costs; and
- the phase/season caps would need to be single-ledger and cumulative; and
- a terminal 365-day run would need to end non-bankrupt with reconciled ledger, NAV and invariants.

None of these is established by source. The committed reference year is documented (`lat.md/validity-evidence.md`) as unprofitable on all three seeds; the prompt explicitly warns that generic reference profitability neither proves nor disproves this persona, so it is cited only as the absence of contrary evidence, not as proof.

## Terminal state

**Not verified.** No run was executed, so there is no terminal ledger, NAV breakdown, invariant report or score to inspect. The engine would validate `extendedSystems.customJobMarket` (`invariants-extra.ts#assertExtendedSystemsState`), the `ancillary` cap seam and ledger balance each Night; those checks are source-verified but unexecuted. A fixed-seed dispatcher probe was explicitly skipped per operator instruction, so no runtime behaviour is claimed.

## Findings

- **CH-02** (Critical), **CH-01** (Critical), **CH-03/04/05/06** (High), **CH-07/08/09/10/11/12** (Medium) all feed the economic failure above.
