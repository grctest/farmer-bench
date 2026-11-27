# Stage 5 — Rationing

WORKS and reaches cash; substitute recovery can mask the headline cap..

## What works

- `supplyShockRationingPct` takes the tightest active cap; `rationedSupplyQuantity` recovers 50% of the shortfall when substitutes exist and reports available/shortfall/used (`supply-shocks.ts:131-141,180-213`).
- The live order path caps `stocked` by the rationed quantity (`input-market.ts:663-686`); `revalidateSupplyShockExposure` trims resting input/fuel deliveries and posts a balanced cash refund from `prepaid_expenses` (`supply-shocks.ts:370-501`).

## What is broken or missing for an AI agent

- With a listed substitute, a 75% cap yields 100% of desired quantity, so the rationing notice never fires even though a shock is active; the 50% recovery is provisional and not source-tagged.

## How to fix

- Expose `rationingPct`, `substituteUsed` and pre-recovery availability in the notice/quote, and register the 50% recovery as a provisional estimate.

## Evidence

- Source-verified: `supply-shocks.ts:131-141,180-213,370-501`; `input-market.ts:663-686`.
- Runtime-probed: `desiredQuantity:100, rationingPct:75, substitutes:["manure"]` → `{availableQuantity:100, shortfallQuantity:0, substituteUsed:true}`.

Lens: Input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent.

Persona: Seed-1 agent watching fuel/fertilizer shocks, re-quoting inputs and choosing which enterprise to sell and when; no genetics or fancy agronomy.
