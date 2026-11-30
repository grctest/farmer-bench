# Stage 4 — Dust-fire loss

Question: does a fire truly destroy or smoke-damage grain?

## Design intent

`lat.md/environmental-systems.md` and `lat.md/compliance-trade.md` define the bin-entry loss and smoke-damaged grade dockage.

## What works (source-verified)

- `recordBinEntry` (`bin-entry.ts:270-358`) applies a 10% value reduction, 2% bushel loss and a `smoke_damaged` grade when the entry hazard fires; `grade-discounts.ts:43` prices `smoke_damaged` at 0.35. The ledger loss and grade mark persist together (resolved prior finding).

## What is broken / missing for an AI agent

- **Medium finding:** there is no spontaneous Night dust-fire event. A source-wide search finds `binDustFireRisk` only in bin entry, status and observation; hot humid grain alone never burns. An agent that avoids entering a hot bin escapes the hazard entirely, so the score is advisory for the most safety-conscious strategy.

## How to fix

Add a seeded Night dust-fire draw for lots with `risk > 60`, with a dedicated RNG stream and bounded loss share, wired into the Night passes in `labor-system.ts`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Loss/settlement on bin_entry is live (:270-358); no Night dust-fire draw remains open (Medium).
