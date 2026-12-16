# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `markets-specialty.ts#postSpecialtySettlement`, settlement block (`:1334-1410`), `scoring.ts#computeNav`.

## What works

A conforming florist delivery posts the premium-bearing IP settlement to cash, consumes the bunch lot from inventory, records the settled lot on the contract, applies buyer standing and certification stages, and deducts a shortfall penalty. Documents, identity, grade and unit gates can each refuse before cash, and every refusal returns a named code with an enabling tool. Over a 365-day year the programme premium, the shortfall charge and the failed-lot discount are all reachable cash effects with matching inventory debits - a real value flow.

## What is broken

No settlement defect beyond stages 4-5 (slot not enforced; shortfall not tracked across deliveries).

## Fix

See F62-1 and F62-2.
