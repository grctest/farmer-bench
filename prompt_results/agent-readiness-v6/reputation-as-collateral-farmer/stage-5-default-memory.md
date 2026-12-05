# Stage 5 — Default memory (`recordDefaultReputation`)

**Verdict: implemented — defaults persist across seasons and are countable;
the only clearing path is the paid, evidence-gated appeal (whose evidence is
not buyer-bound, REP-04).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | No direct tool; consequences surface via `get_reputation`, `get_market_standing`, credit tools | `community.ts:401-470`, `market-channels.ts:377-399` |
| Reachable | Forward shortfall/default settlement; loan-default consequences | callers below |
| Executed | `recordDefaultReputation`: hit = lost>100,000c ? 30 : 25; reason `'forward contract defaulted'` increments `defaults` | `reputation.ts:265-278`, `adjustReputation:238` |
| Effective | Score −25/−30 moves price/terms/fees immediately (stages 2–3); shortfall path also blacklists + liens the crop | `marketing-contracts.ts:1288-1359` |
| Observable | `get_reputation`/`reputationReport` expose `defaults`, `violations`, `lastReason`; default notices carry amounts | `reputation.ts:430-459`, `marketing-contracts.ts:1347-1358` |
| Settled/durable | Persisted counterparty record; invariant bounds score/defaults/violations; **no season reset** in any Night pass traced | `invariants-community.ts:206-227` |
| Repeatable | Second default hits again from the new score (clamped ≥0); `defaults` accumulates. Clearing only via appeal (below) | `reputation.ts:235-243` |

## Complete trace

Writer 1 (seller shortfall, Night forward settlement):
`forwardDefaultOutcome(...)` → blacklist + standing hit + marker + lien
(`marketing-contracts.ts:1282-1359`) → `recordDefaultReputation(next,
contract.buyer, defaultOutcome.netLossCents)` (`:1314-1318`).
Writer 2 (buyer-default haircut): collection/write-off path →
`recordDefaultReputation(next, contract.buyer, haircutCents)` (`:967`).
Writer 3 (loan default): `recordLoanDefaultConsequences(state, lostCents,
counterpartyId='lender')` → credit-rating event + `recordDefaultReputation`
(`credit.ts:540-550`); callers in the lending Night path (grep-verified
import at `credit.ts:18`).

Memory semantics: `adjustReputation` increments `defaults` iff the reason
string contains `'default'` (`reputation.ts:238`) — both writers use reasons
containing it (`'forward contract defaulted'`), so the counter is reliable
for these paths but string-coupled (a future reason rename silently stops
counting — noted, not ranked).

Clearing audit: no tool deletes/rewrites a reputation record directly.
`restoreDefaultReputation` (+30, defaults−1,
`marketing-contracts.ts:194-217`) is called **only** from
`appeal_contract_default` after the 25,000c fee and evidence gate (stage 4),
and `clearReputationViolations` zeroes the violation count in the same
handler (`tools/registry/market-channels.ts:103-116,351-357`). So "cannot be
cleared by a caller" holds in the narrow sense — the caller can only buy the
documented appeal, whose evidence weakness is REP-04.

NAV reconciliation: buyer/contractor/vet reputation has **no NAV bucket**
(header contract `reputation.ts:4-7`); the two priced exceptions are
landlord reputation `(score−50)×400c` (`scoring.ts:449-454`, ±20,000c at
0/100) and neighbour standing (prompt 112). A reputation-collateral strategy
therefore changes NAV only through realized sale prices/fees and the
landlord bucket — there is no `computeNav` line to farm by raising elevator
standing itself (source-verified absence in `environmentalQualityBreakdown`,
`scoring.ts:364-549`).

Second-season check (source-verified): no Night pass resets
`state.reputation`; year rollover touches food-bank window, patronage, tax,
etc. only. A default in year 0 still prices year-1 sales.
