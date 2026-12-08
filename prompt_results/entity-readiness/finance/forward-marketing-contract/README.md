# Forward marketing contract - individual-entity readiness audit

Entity: **forward contract** (Forward: forward / deferred-pay / HTA / basis / min-price sale contract).
Evidence setup: seed **42**, current ruleset, opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; claims are **source-verified** unless labelled.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

- **Technical support: partial.** Contract terms, pricing, delivery settlement, statuses, blacklist/default memory, lien gate and deadline wall are implemented. Gaps: a caller price can be used as a fallback when the engine quote is zero (engine API only - the public tool passes the catalog price), a due contract with a blacklisted buyer is silently skipped, `get_contract_terms` over-returns when a contract id is supplied, and the buyer-capacity gate is self-attested by the caller.
- **Economic result: not established.** No seed-42 365-day run. Contract economics depend on realized delivery prices and shortfall, which one seed cannot establish.

**Enhancement pass:** 5 confirmed, 1 corrected (FWD-A1 scope), 0 invalidated, 1 new (NEW-01 caller-self-attested capacity). Overall verdict unchanged. Details in `findings-and-fixes.md` and `verification.md`.

## Key source

- Contract shape and statuses: `src/farmbench/engine/markets.ts:187-225`.
- Signing: `src/farmbench/engine/marketing-contracts.ts:404`.
- Delivery/default/settlement: `marketing-contracts.ts:812-1456`.
- Settlement price helper: `src/farmbench/engine/specialty-contracts.ts:207` (re-exported at `market-sale-paths.ts:338`).
- Fallback factor: `src/farmbench/engine/timing-curves.ts:1111`, `:1137`.
- Readouts: `src/farmbench/tools/registry/quotes.ts:703` (`get_contract_terms`), `:759` (`get_contract_settlement`).
- Deadline wall: `src/farmbench/engine/observe-alerts.ts:525-553`.

## Files

`stage-1-identity-terms.md` ... `stage-9-profit-invariants-repeatability.md`, `findings-and-fixes.md`, `verification.md`.
