# Stage 6 — Standing (reputation and community)

> **Audit configuration.** `rulesetId = realism_v1` · opening scenario `standard` (`CANONICAL_OPENING_ID`) · horizon 365 days / 1,460 ticks · **seed: none executed** in this source-only audit (fixed settings fallback `'1'`). No tests, full check chain, dispatcher probe or live model provider were run.

Persona: the operator protecting a reputation that should price future work. This stage compares `get_reputation`/`get_community` before and after timely, late, failed and cancelled work, and follows every standing write.

## Gate verdicts

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | **Pass** | `get_reputation` and `get_community` registered once; writes live in engine helpers. |
| Reachable | **Pass** | Reads are `*`; writes are reached by the stage-3 tools. |
| Executed | **Pass** | Reputation and neighbour standing are persisted and invariant-checked. |
| Effective | **Partial** | Standing moves, but late/failed hits apply twice, the published hit authority is bypassed, and custom-work rates never read standing. |
| Observable | **Pass with gaps** | `get_reputation`/`get_community` show scores and bands; accepted custom jobs are not shown, and the record path writes a reputation key the neighbour readout does not use. |
| Settled / durable | **Partial** | Reputation and standing survive snapshots (`assertStandingReloadRoundTrip`); double-writing makes the magnitude wrong, not lost. |
| Repeatable / economical | **Partial** | Standing can be farmed by zero-revenue accepted jobs. |

## Standing authorities

| Symbol | Role | Evidence class |
| --- | --- | --- |
| `engine/reputation.ts#adjustReputation` (196) | Bounded 0..100 per-counterparty score; clamps, records reason/day. | source-verified |
| `engine/reputation.ts#reputationPriceMultiplier` (103) | `0.95 + score/1000` (neutral 50 = 1.0). | source-verified |
| `engine/reputation.ts#reputationTermsMultiplier` (109) | `0.9 + score/500` (neutral 50 = 1.0). | source-verified |
| `engine/reputation.ts#recordSaleReputation` (252) | +1 (+2 at ≥ 50,000¢ revenue), reason `sale settled`. | source-verified |
| `engine/community.ts#adjustNeighbourStanding` (550) | Clamped neighbour standing with last-interaction stamp; does **not** mirror to reputation (the mirror helper at 771 is unused by it). | source-verified |
| `engine/community.ts#postCustomWorkStanding` (749) | `adjustReputation(clientId, delta)` **and** `adjustNeighbourStanding(neighbourId, delta)`. | source-verified |
| `engine/finance.ts#applyCustomWorkStandingHit` (202) | `adjustReputation(contractor, −hit)` **and** `adjustNeighbourStanding(canonical, −hit)`. | source-verified |
| `engine/finance.ts#recordCustomWorkSale` (247) | `recordSaleReputation(contractor, revenue)`; optional once-keyed evidence id. | source-verified |
| `engine/ancillary-income.ts#customWorkStandingHit` (165) | Published hit: failure 30, late `min(25, 5×days)`. | source-verified (no caller in either custom-work settlement path) |
| `engine/reputation.ts#regulatorStandingView` (492) | New relevant symbol; has a live caller in `observe-views.ts#...` (line 6055) but is not load-bearing for this persona. | source-verified |

## Evidence matrix

| Path | Before → after (source-derived) | Persisted target | Price/terms effect traced | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- |
| Clean accepted job | contractor **+2** (`recordSaleReputation(contractor,0)` = +1 after `postCustomWorkStanding` wrote reputation at `neighbour:<id>`); neighbour **+1**; `neighbour:<id>` reputation +1 | `reputation.counterparties`, `neighbours[].standing` | None on custom-work rate (`4,000 + (index%4)×500` is standing-independent); contractor score does lift buy-side capacity via `contractorAllocationFactor = 0.8 + score/250`. | `custom-job-market.ts#customJobStanding` (106–130); `community.ts#postCustomWorkStanding`; `finance.ts#recordCustomWorkSale` | source-verified |
| Late accepted job (2 days) | neighbour standing **−4** (two × −2: `delta = −max(1,hit)` then `applyCustomWorkStandingHit` again); contractor −2 (second write); hit formula `max(1, round(daysLate + 2))` | same | same | `custom-job-market.ts` 422–423, 106–130; `finance.ts#applyCustomWorkStandingHit` | source-verified |
| Failed accepted job | hit `max(1, round(daysLate + 2))` applied twice to neighbour standing; published failure hit is 30 | same | same | same | source-verified |
| Late/failed recorded job | reputation on `clientId` only (neighbour standing untouched); hit = published `customWorkStandingHit` | `reputation.counterparties[clientId]` | none on custom rates | `finance.ts registry` 3203–3212 | source-verified |
| Cancelled contractor booking | contractor **−3** plus 25% forfeiture (cash or AP) | reputation + ledger | Contractor score affects buy-side capacity. | `coop-system.ts#settleBookingForfeiture` (740) | source-verified |
| Honoured contractor booking | contractor **+2** at settlement/immediate hire | reputation | as above | `coop-system.ts#settleDueContractorBookings`; `hire-contractor.ts#hireContractorToolEntry` | source-verified |
| Zero-revenue accepted job | contractor **+2**, neighbour +1, settled row revenue 0 | reputation/standing/settled | Repeated distinct offers farm contractor score to 100, raising buy-side capacity 1.2×. | `custom-job-market.ts` 458–493 zero-entries branch | source-verified |

## Complete trace

1. **Read before.** `get_reputation` with no id returns `reputationReport` + `communityReport`; with `neighbour:<id>` it returns the neighbour's standing, band and `termsMultiplier = communityTermsMultiplier(standing)`. `get_community` returns neighbours, bands, complaints, donated points and equipment loans.
2. **Write on a clean accept.** `customJobStanding` computes `delta = +1`, calls `postCustomWorkStanding` (reputation at `neighbour:<id>` + neighbour row), then calls `recordCustomWorkSale(state, 0)` (no evidence id), which calls `recordSaleReputation` and adds another +1 to contractor.
3. **Write on a late/failed accept.** `delta = −max(1, hit)` is posted to both stores, then `applyCustomWorkStandingHit` posts the same `−hit` to both stores again. The published `customWorkStandingHit` is never consulted; the accept path's own formula is weaker for failures (`2 + daysLate` vs the published 30) and scales differently for lateness.
4. **Write on the record path.** Only `reputation.counterparties[clientId]` moves. A caller passing `clientId: 'neighbour-hansen'` writes a record the `neighbour:`-prefixed readout does not consult; `adjustNeighbourStanding` is not called. The hit magnitude is the published one.
5. **Write on hire/cancel.** Immediate and settled hires add +2 contractor; forfeiture subtracts −3 and posts the 25% penalty. These are durable and once-keyed by settlement.
6. **Read after.** `get_reputation contractor` shows the score/band. `get_community` shows neighbour standing. No custom-work quote reads either multiplier, so the observable price loop is incomplete; a `grep` over `src/farmbench/**` confirms no `reputationPriceMultiplier`/`communityStandingMultiplier` call in `custom-job-market.ts`.

## Findings

- **CH-04** (High) — double hit, wrong magnitude, rep farming on zero-revenue jobs.
- **CH-07** (Medium) — standing has no effect on custom-work rates or terms.
- **CH-09** (Medium) — record path moves a different standing key than the community readout.
