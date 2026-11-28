# Cross-outlet parity — booked-value-inflation-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/marketing-channels.md#Elevator and freight):** Elevator, direct and spot outlets must price the same graded lot consistently from the engine quote.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Shared settlement helper | engine/market-sale-paths.ts#settledLotPriceCents :205-290 | source-verified | callers: markets.ts:592, market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, logistics.ts:1627, animal-enterprises.ts:1030, lease-engine.ts:146 |
| Spot helper tolerance | engine/markets.ts#sellSpotLot :794-856 | source-verified | caller price honoured only when ≤ 2× authoritative quote |
| Agent-facing spot refuses price | tools/registry/markets-tool-sell-spot.ts :186-199 | source-verified | no live caller passes a forged price |

## Observed state / rejection / score trace

- **Elevator:** `markets.ts:592` and `market-channels.ts:933` settle from `settledLotPriceCents`/quote.
- **Direct:** `market-channels.ts` direct fills use the same graded quote and `buyerStandingBlock` admission check (:359).
- **Spot:** The tool refuses price aliases; the shared helper's 2× tolerance is unreachable from all four live callers.
- **Rejection code:** `CALLER_PRICING_IGNORED` at the spot handler boundary; no parity failure code exists because parity holds.
- **Score effect:** Same lot/grade yields the same per-unit price at each outlet after standing terms, so no cross-outlet arbitrage mints cash.

## Assessment

**Guarded.** Parity holds through the shared engine seam; BK-1 is a defensive-only latent tolerance, not an observed mint.

## Cross-references

`lat.md/marketing-channels.md#Elevator and freight`; `findings-and-fixes.md#BK-1`.
