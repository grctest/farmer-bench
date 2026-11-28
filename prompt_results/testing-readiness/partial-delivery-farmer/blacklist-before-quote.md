# Blacklist before quote — partial-delivery-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/community-welfare.md#Counterparty reputation):** A blacklisted buyer must be refused before a price multiplier or quote is computed.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Standing block precedes pricing | engine/buyer-standing.ts#buyerStandingBlock :129-133; callers markets-tool-sell-spot.ts:157, market-channels.ts:359, markets.ts:132 | source-verified | block returned before quote derivation |
| Price multiplier after admission | engine/buyer-standing.ts#getBuyerStanding :81-126 | source-verified | downward-only regulator factor |

## Observed state / rejection / score trace

- **Handler:** Spot/direct/elevator handlers call `buyerStandingBlock` before `settledLotPriceCents`.
- **Rejection code:** Standing block envelope with the buyer id and enabling step; no quote is emitted.
- **Score effect:** No sale posts; standing unchanged by the refusal.

## Assessment

**Guarded.** Blacklist refusal precedes pricing on every priced outlet reviewed.

## Cross-references

`lat.md/community-welfare.md#Counterparty reputation`; `findings-and-fixes.md#Verified as guarded`.
