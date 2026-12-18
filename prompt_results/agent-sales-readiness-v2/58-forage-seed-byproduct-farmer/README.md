# Forage, seed and byproduct sales — agent-readiness audit

Lens: **hay priced by tested RFV while seed has no revenue path at all**. Persona: an AI
agent running one fixed-seed 365-day season that cuts and stores hay, tests RFV, sells
forage through the public tool surface, and tries to sell seed and byproducts.

**Verdict: READY-WITH-GAPS.** The hay sale, forage storage and byproduct bulk-sale paths
are live and post real cash; a tested RFV really reaches the settled quote. But the RFV
test can only *lower* the quote (it is centred on a ≤100 quality score while untested hay
defaults to 100), the sales observation is pruned away before the agent sees it, and the
committed counterfactual for this persona exercises none of it.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Forage status is observable; the sales slice is budget-pruned. |
| 2 | Storage | [02-storage.md](02-storage.md) | `FORAGE_STORAGE` bands and capacities have live callers. |
| 3 | RFV test | [03-rfv-test.md](03-rfv-test.md) | Test reaches the quote, but expected RFV ≤ 100 vs an untested 100. |
| 4 | Forage sale | [04-forage-sale.md](04-forage-sale.md) | `sell_forage` settles cash from the engine quote; caller price ignored. |
| 5 | Seed path | [05-seed-path.md](05-seed-path.md) | Seed is buy-only by design; deposit is 10%, no sale tool exists. |
| 6 | Byproduct path | [06-byproduct-path.md](06-byproduct-path.md) | Straw/manure sell via `sell_bulk_lot`; the straw once-key is unarmed. |
| 7 | Settlement ticket | [07-settlement-ticket.md](07-settlement-ticket.md) | Hay posts to cash; bulk lots post `other_income`; no seed mint. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Committed lens is a hay book-value proxy; no RFV/seed/byproduct evidence. |

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked register.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed scenario or
baseline entry; **runtime-probed** = a fixed-seed probe run for this audit (none here: the
operator's compute constraint ruled out a 365-day replay, and no short dispatcher call was
indispensable). Every finding cites a file/symbol pair with its live-caller chain.
