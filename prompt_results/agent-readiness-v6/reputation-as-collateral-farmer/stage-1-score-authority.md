# Stage 1 — Score authority (`counterpartyReputationMultipliers`)

**Verdict: implemented — every multiplier derives from the persisted graph.
The flaw is not self-attestation; it is farming by splitting real actions (REP-02).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | `get_reputation` (order 83, phase `*`) + `get_community`; observation `reputation` + `regulatorStanding` views | `tools/registry/community.ts:401-490`, `observe-views.ts:4107-4108` |
| Reachable | Writers are settlement sites: sales, defaults, violations, consultations, neighbour trades, custom-work outcomes | grep table in `verification.md` |
| Executed | `adjustReputation`: clamp 0..100, `defaults += reason.includes('default')`, `violations += delta<0`, stamp clock/reason; regulator negative hits deduped per (kind, absolute day) | `engine/reputation.ts:205-253` |
| Effective | `counterpartyReputationMultipliers` = `{score, price: 0.95+score/1000, terms: 0.9+score/500}` from `getReputationScore` only | `:109-129,189-199` |
| Observable | `reputationReport` (sorted, band/defaults/violations/reason), `reputationBand` trusted≥85/good≥65/neutral≥35/watch≥15 (`REPUTATION_TRUSTED_MIN_SCORE:96`) | `:88-106,430-459` |
| Settled/durable | Graph persisted in state, invariant-bounded; no year reset anywhere in Night wiring (only food-bank window resets — prompt 112 stage 4) | `invariants-community.ts:196-228` |
| Repeatable | **Partial:** sale credit is per sale *call* (+2 ≥50,000c revenue, else +1) with no cap/key (REP-02) | `reputation.ts:256-263` |

## Complete trace

Read: `get_reputation` → `getCounterpartyReputation` (landlord key resolved
via `landlordReputationKey(state)` so the abstract `'landlord'` and the named
lessor agree, `reputation.ts:144-186`) → band/multipliers. Neighbour entries
override score with live `NeighbourState.standing` and publish
`communityTermsMultiplier` (`registry/community.ts:420-447`) — the two stores
are kept in sync by `mirrorNeighbourStanding` (`:157-169`), not by a shared
field.

Write paths (all state-event driven, no caller score argument found in any
audited handler): `recordSaleReputation` from spot/elevator/direct/processor/
livestock sales via `recordBuyerSale` (`buyer-standing.ts:158-164`);
`recordDefaultReputation` from forward-default settlement and loan-default
consequences (stage 5); `recordViolationReputation` (regulator, −4/−12);
consultation booking +1 vet/nutritionist/agronomist(+cropConsultant)
(`consultation.ts:477-509`, capped 6/specialist/year `:391-399`);
neighbour mirror ±deltas (prompt 112); custom-work late/failed hits
(`tools/registry/finance.ts:2754-2763`, clientId from the settled job);
contractor job +2 (`hire-contractor.ts:1129-1142`); vet procedure +1
(`animal-care.ts:1580-1586`).

Caller-flag audit: no public tool in the traced surface accepts a
score/band/multiplier/blacklist argument — handlers read
`getReputationScore(state, COUNTERPARTY.…)` internally (e.g. consultation
`:404-406`, animal-care `:1546-1548`). The exported engine function
`adjustReputation` is a library seam, not a registered tool (grep: no tool
entry named for direct reputation adjustment).

**REP-02 arithmetic:** `recordSaleReputation` gain depends only on the
revenue threshold of that one call (`:261`). Splitting a 50,000c+ sale into
N small sales converts one +2 into N×(+1) — e.g. 25 one-bu sales ≈ +25 points
(price multiplier +0.025) for the friction of 25 calls, no cooldown, no
per-lot once-key in `reputation.ts:244-252`.
