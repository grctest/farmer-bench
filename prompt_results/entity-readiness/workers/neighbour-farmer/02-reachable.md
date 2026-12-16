# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Trade path exists | `trade_with_neighbour` (`src/farmbench/tools/registry/community.ts:881`) | source-verified |
| Trade eligibility is catalog-derived | `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:99-102`) | source-verified |
| Standing affects price/terms | `communityStandingMultiplier` 0.95-1.05 and `communityTermsMultiplier` (`community.ts:144-170`) | source-verified |

## Trace

- Tool: `trade_with_neighbour`
- Handler: community trade
- Mutation: cash/inventory + standing
- Symbols: `communityStandingMultiplier`, `communityTermsMultiplier`
- Class: source-verified

## Assessment

Pass: standing has a real price effect.
