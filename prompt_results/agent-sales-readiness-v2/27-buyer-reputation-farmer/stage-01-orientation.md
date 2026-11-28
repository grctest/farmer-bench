# Stage — Orientation

Audit lens: Counterparty scores move effective price and terms; defaults blacklist buyers.

## What this stage checks

Does `buildObservation` expose counterparty scores, terms and blacklist status?

## Sources consulted (re-run)

`src/farmbench/engine/observe.ts:1573-1587`

Design intent: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`.

## Verified result

PARTIAL — `counterparties` shows id, score, band, `priceMultiplier` and enabling tool; no `termsMultiplier`, and standing status is implied rather than named.

## Findings

Linked findings: [F-03](findings-and-fixes.md#f-03)

## Fix pointer

Add `termsMultiplier` and a standing/blacklist flag to the buyer slice.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
