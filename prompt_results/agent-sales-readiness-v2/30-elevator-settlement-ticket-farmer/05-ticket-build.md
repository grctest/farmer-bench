# Stage 5 — Ticket build

Question: is `buildSettlementTicket` called by the settle tool with the real lot, not a fabricated
one?

## What works

- **source-verified** `settle_elevator` resolves the real inventory lot (by id or crop) and refuses unknown/empty lots before any ticket math (`logistics.ts` elevator handler).
- **source-verified** It builds the ticket from the actual lot: raw quote, post-mixing/reveal grade,
  paid quantity and shrink from `estimateElevatorShrink`, drying fee, cracked and inspection dockage,
  queue cost and certification premium (`logistics.ts:1975-1995`).
- **source-verified** `buildSettlementTicket` (`elevator.ts:922`) asserts non-negative inputs,
  rejects shrink above delivered quantity, prints every deduction as a named line, and returns
  `grossCents`/`deductionsCents`/`netCents` where net is the sum of lines.
- **source-verified** The ticket is reconciled against the ledger cash delta with
  `settlementCashReconciliation`; a variance returns the unchanged state (`logistics.ts:1996-2020`).
- **source-verified** Other live ticket callers: community outlet (`community.ts:721`, `:1091`) and
  the `haul_load` settlement (`logistics.ts:874`).

## What is missing

- **source-verified** The ticket does not carry the lot id or the programme identity, so a receipt
  cannot be tied back to the lot from the ticket alone (the result payload adds `lotId`).
- **source-verified** The queue idle cost is both a ticket line and a separate ledger posting, so the
  agent must read the result to see it twice.

No fabricated-lot path found.
