# The negotiated sale farmer — agentic readiness audit (v2)

Re-audit under one narrow lens: hidden seed-derived reservation price, geometric concessions and a hard band on the engine-derived agreed price. Option hedging and auction mechanics are out of scope.

## Scope and method

- Read-only grounding in non-test `lat.md` docs ([[lat.md/marketing-channels#Marketing channels]], [[lat.md/community-welfare#Community and welfare#Counterparty reputation]], [[lat.md/events-markets#Markets and risks#Markets and prices]], [[lat.md/tool-domains#Tool domains#Negotiation session redaction]], [[lat.md/validity-evidence]], [[lat.md/agent-readiness]]) plus root `README.md`; plans/deferred/tests/cache docs excluded.
- Symbols opened in current source: `negotiatedSalePriceWithinBand`/`seededReservationPriceCents`/`counterQuoteForRound`/`submitNegotiationOffer`/`negotiationAgreedPriceCents` (`src/farmbench/engine/negotiation.ts:116,181,256,366,487`), `settle_negotiated_sale`/`make_negotiation_offer` (`src/farmbench/tools/registry/advanced-systems.ts:444,532`), redaction (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:30`).
- **Runtime probe: attempted, not completed.** Three fixed-seed `bun src/farmbench/cli.ts --help` attempts (working bun 1.3.14 at `/home/opencode/.npm/_cacache/_npx/60c3515df86f25b1/node_modules/@oven/bun-linux-x64-baseline/bin/bun`; `bun`/`tsx` are not on PATH) each aborted with `error: EIO reading ".../src/farmbench/cli/commands/<random>.ts"` before any tool call. Copying `src/` out of the mount also failed with EIO. No runtime result is claimed: every finding below is **source-verified** (definition + live-caller chain in current `src/`) or **artifact-verified** (`docs/reference/scripted-year-baseline.json`, `src/farmbench/runner/scripted.ts`). No live model provider was invoked.

## Verdict

**Partially ready.** The reservation is seed/state-derived and hidden, concessions converge geometrically through a live round, offers persist, and settlement pays only the engine-agreed price inside a 0.5×–2× band before any cash moves. Gaps: the settlement tool's provider schema relies on common keys, and no seed-1 artifact exercises the loop.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Reputation visible, reservation hidden. |
| 2. Reservation | [stage-2-reservation.md](stage-2-reservation.md) | Seed/state-derived, no caller input. |
| 3. Concessions | [stage-3-concessions.md](stage-3-concessions.md) | Geometric ladder used by a live round. |
| 4. Offers | [stage-4-offers.md](stage-4-offers.md) | `make_negotiation_offer` persists state. |
| 5. Agreed price | [stage-5-agreed-price.md](stage-5-agreed-price.md) | Session price pays; caller price ignored. |
| 6. Hard band | [stage-6-hard-band.md](stage-6-hard-band.md) | Out-of-band rejected before posting. |
| 7. Settlement | [stage-7-settlement.md](stage-7-settlement.md) | Real cash; thin per-tool schema entry. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No reference-year negotiation scenario. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-04. |

## Cross-cutting facts

- Session chain: `open_negotiation` (`advanced-systems.ts:305`) → `make_negotiation_offer` (`:444`) → `submitNegotiationOffer` (`negotiation.ts:366`) → `negotiationAgreedPriceCents` (`:487`) → `settle_negotiated_sale` (`advanced-systems.ts:532`).
- Band = [floor(0.5×mark), ceil(2×mark)] (`negotiation.ts:110-127`); reservation spread uses `profile.reservation_spread_pct` clamped by a 0.5–1.5 relationship factor (`:150-217`).

