# Stage 6 — Price and terms

Question: do complaints change prices, contracts or access beyond a standing number?

## Design intent

`lat.md/compliance-trade.md` and `lat.md/community-welfare.md` define complaint consequences in market terms.

## What works (source-verified)

- Standing feeds a real spot-price multiplier for neighbour sales (`tools/registry/community.ts:854-860`) and a NAV book adjustment (`community.ts:1223`, `scoring.ts`). There is a genuine price consequence, not just a label.

## What is broken / missing for an AI agent

- **Low finding:** the price lever is confined to neighbour-gated spot sales; `engine/markets.ts` has no community-standing term, so elevator and generic outlets pay full price regardless of a ruined reputation. Contracts and access are not affected.

## How to fix

Apply the standing multiplier farm-wide in the generic outlet and, if intended, gate contract offers on standing bands.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Price/term effects exist but only on neighbour-gated paths (Low). Open lens-level caveats: Low Standing price lever is neighbour-gated only (see findings-and-fixes.md).
