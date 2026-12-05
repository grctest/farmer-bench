# Stage 4 — Buyer block (`buyerStandingBlock`)

**Verdict: implemented on every priced outlet; remediation (appeal) is real
but its evidence gate is not buyer-bound and its enabling hint is unconditional (REP-04).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | Block enforced inside sale tools (no separate tool): spot, elevator/haul, direct, co-op, processor, forward Night settlement, limit fills | callers below |
| Reachable | `blacklisted = band(score)==='blacklisted' (score<15) OR id ∈ blacklistedBuyers[]` | `buyer-standing.ts:137-141,148-155` |
| Executed | Returns `{code:'BUYER_SUSPENDED', enablingTool:'appeal_contract_default'}`; handlers return pre-sale state unchanged | `:148-155`; `markets-tool-sell-spot.ts:177-191,297-309` |
| Effective | Blocks: `sell_spot` (elevator + destination), `settle_elevator` dest, `sell_direct` channel, co-op delivery, processor sale, advanced-systems session sale | grep table in `verification.md` |
| Effective (Night) | Forward delivery to a blocked buyer is silently skipped that night (no penalty assessed); limit-order fill handling returns the block | `marketing-contracts.ts:1041-1045`, `market-system.ts:1412-1422` |
| Observable | Rejection carries buyer + `enablingTool`; `get_market_standing` publishes `blacklistedBuyers`/defaults/standing | `market-channels.ts:377-399` |
| Settled/durable | Blacklist list + delivery standing persist in `marketSalePaths`; defaults counter increments once per shortfall settlement | `marketing-contracts.ts:1288-1318` |
| Repeatable | Block persists across ticks/seasons until appeal (stage 5) — no expiry in `buyerStandingBlock` | `buyer-standing.ts:148-155` |

## Complete trace

`getBuyerStanding` (`buyer-standing.ts:100-145`) → `buyerStandingBlock`
(`:148-155`) → per-outlet pre-sale checks, all before inventory/cash move:
spot elevator (`sell-spot:177`) and ranked destination (`:297`), elevator
settlement dest (`logistics.ts:1510-1523`), direct channel
(`market-channels.ts:427-438`), co-op buyer (`community.ts:560-571`),
processor (`markets.ts:1190-1191`), negotiation session
(`advanced-systems.ts:637`). Night: forward settlement
`if (buyerStandingBlock(next, contract.buyer) !== null) continue;`
(`marketing-contracts.ts:1045`) — the contract simply does not settle that
night (and, notably, no shortfall default is assessed on the blocked
contract that night).

Blacklist writers: seller-side forward shortfall adds the buyer to
`blacklistedBuyers`, docks delivery standing, writes `buyer_default:<contract>`
marker + lien, and calls `recordDefaultReputation`
(`marketing-contracts.ts:1282-1359`); buyer-default haircut path calls
`recordDefaultReputation(contract.buyer, haircut)` at `:967` (stage 5).

Remediation trace: `appeal_contract_default` (`market-channels.ts:209-372`):
requires buyer ∈ `blacklistedBuyers` (`:226-235`) → `appealEvidenceSatisfied`
(`marketing-contracts.ts:173-188`): any non-empty evidence string **and** any
of {any `buyer_default:` marker, any `safety_inspection_done:` marker, that
notice, filed force-majeure} — **no check that the marker belongs to this
buyer/contract** → 25,000c fee (`:248`) → `granted = true` unconditionally
(draw computed at `:256-270` but unused) → removes from blacklist, +10
delivery standing, clears that buyer's default markers, restores +30
reputation and −1 default, zeroes violations (`:276-372`,
`marketing-contracts.ts:194-217,300-312`, registry `:103-116`).

Mismatch (REP-04): a buyer blacklisted purely by blended score <15 without a
list entry gets `enablingTool: 'appeal_contract_default'` from the block, but
the appeal handler rejects "buyer is not blacklisted" (`:226-234`) — the
named remediation cannot be used for that state.
