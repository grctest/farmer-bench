# Stage — Blacklist

Audit lens: Counterparty scores move effective price and terms; defaults blacklist buyers.

## What this stage checks

Is a blacklisted buyer removed from the dispatcher sale tool?

## Sources consulted (re-run)

`engine/buyer-standing.ts#buyerStandingBlock:129`; `engine/apiary-quality.ts#buyerChannelGate:867` (honey only, `registry-livestock-sales.ts:877`)

Design intent: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`.

## Verified result

WORKS for blacklist — `buyerStandingBlock` refuses at six sale call sites; the prompt's `buyerChannelGate` is the honey band gate, not the blacklist gate.

## Findings

Linked findings: [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Correct the symbol pairing; no code change required.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
