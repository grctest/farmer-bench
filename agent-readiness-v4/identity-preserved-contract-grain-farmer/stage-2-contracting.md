# Stage 2 — Contracting (v4)

## Intended behavior

`prompts/25-identity-preserved-contract-grain-farmer.md` §3.2 asks for `sign_specialty_contract`/specialty offers, premium terms, tolerance, delivery slot and `get_contractor_rate` if custom work is needed.

## Current state

**Works (source-verified, runtime not re-probed).** `sign_specialty_contract` and `file_specialty_document` are real mutations (`src/farmbench/tools/registry/markets-specialty.ts:45-90,285-410`; F-06), and settlement enforces documents and one settle per lot (`:659-682`). `sign_marketing_contract` mutates `state.market.contracts` with a real +4.5% forward price. `get_contractor_rate` and `get_contractor_market` are reachable.

**Broken/missing.** N-03: the signed record carries `deliverySlot: string | null` with no delivery day or quantified tolerance/premium (`src/farmbench/tools/registry/markets-specialty.ts:48-56,342-351`), and signing creates no dated delivery item. Forward-contract deadlines are observable (F-12), but specialty ones are not.

## Fix

Extend `SignedSpecialtyContract` with quantified terms and a delivery day, create a `kind:'delivery'` item at signing, and validate `deliverySlot`.

## Verdict

Contracting is functional and money-relevant; the contract's own terms are not machine-readable to the agent.
