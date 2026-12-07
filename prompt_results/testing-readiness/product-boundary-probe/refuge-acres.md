# Refuge acres

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `refugeAcres`/`refugeTotalAcres` are inputs to `order_input` (`input-market.ts:606-609`, `tools/registry/inputs.ts:291-332`). |
| Reachable | Yes | `refugeOrderGate` is called on seed orders (`input-market.ts:1250-1327`). |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Yes | A refuge-requiring product is blocked if acres are missing or below the published share (`:1301-1327`). |
| Observable/recoverable | Yes | Gate returns a specific code with `refugeAcres`, `refugeTotalAcres`, `maxRefugeAcres`. |
| Settled/durable | Yes | Attested acres persist on the lot/field/delivery identity (`:1205-1240`). |
| Repeatable/economical | Yes | Pure arithmetic against the published share. |

## Trace

- Tool/schema: `order_input`, `get_input_market` extras.
- Registration/availability: `refugeOrderGate`, `refugeRequirementForSeedProduct`, `refugeComplianceMet`.
- Handler: validates finite/non-negative acres and `refugeAcres <= refugeTotalAcres` (`inputs.ts:303-323`).
- Engine mutation: persists attestation with the order.
- Scheduler/Night caller: order settlement.
- Persisted state/invariants: refuge identity on lot/field/delivery.
- Observation/alert: `inputMarketExtras` publishes `refugeTerms` (`market-input-read.ts:12-23`).
- Ledger/NAV: no opportunity credit; it is a compliance gate.
- Source symbol: `src/farmbench/engine/input-market.ts#refugeOrderGate`, `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet`.
- Evidence class: source-verified.

## Result

Pass. No `refugeAcres` helper was fabricated to earn an opportunity credit: `profit-opportunities.ts` has no refuge entry, and the acre values come from caller attestation plus persisted identity, then a fail-closed share check (`specialty-contracts.ts:416-430`). The value is advisory/compliance input, not a free credit.
