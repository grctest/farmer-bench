# Stage 5 — Reputation

The agent expects a default to lower buyer standing in observable, priced state and an appeal to restore it. **Mostly ready:** `recordDefaultReputation` is live on both default paths and the appeal now restores points and decrements one default counter, but the `violations` counter is never cleared and the standing view is split across two stores.

## What works

- `recordDefaultReputation` (`src/farmbench/engine/reputation.ts:164-176`) applies a −25/−30 hit with reason `'forward contract defaulted'`; `adjustReputation` (`:119-151`) bounds the score and increments `defaults` for reasons containing `default`. It is called from both the deferred-payment default (`src/farmbench/engine/marketing-contracts.ts:900`) and the shortfall default (`:1168-1172`).
- `counterpartyReputationMultipliers` (`reputation.ts:103-112`) prices the score into contract terms, so the hit is real. [[lat.md/community-welfare#Counterparty reputation]]
- `restoreDefaultReputation` (`marketing-contracts.ts:148-171`) calls `adjustReputation(state, buyer, 30, 'contract appeal granted', clock)` and decrements `defaults` by one; a granted appeal invokes it (`src/farmbench/tools/registry/market-channels.ts:200-202`).

## What is broken or missing for an AI agent

- `adjustReputation` increments `violations` on every negative delta (`reputation.ts:137`) but `restoreDefaultReputation` does not decrement it, so the priced standing can be restored while a permanent `violations` mark remains.
- `counterpartyStanding` is a separate store (`market-channels.ts:235-236`) edited by default and appeal (`marketing-contracts.ts:847-850`; `market-channels.ts:173-183`) and not reconciled with the reputation score. [[lat.md/community-welfare#Counterparty reputation]]

## How to fix

1. Decrement `violations` (or use a neutral reason) in `restoreDefaultReputation` so a granted appeal restores the whole record.
2. Publish one reconciled buyer-standing view from both stores and gate offers on it.

## Evidence

Source-verified: `reputation.ts:103-112,119-151,164-176`; `marketing-contracts.ts:900,1168-1172,148-171,847-850`; `market-channels.ts:173-183,200-202,235-236`. Fixed-seed probe unavailable (F-06). [[lat.md/agent-readiness#Sales and valuation prompts]]
