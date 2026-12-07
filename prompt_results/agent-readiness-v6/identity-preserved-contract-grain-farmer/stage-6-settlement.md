# Stage 6 — Settlement

Tools: `settle_specialty_contract` (`M/A/E`) against a real lot; compare `sell_spot` (`E`), `settle_elevator` (`M/A/E`), `sell_direct` (`M/A/E`). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Settlement tool registered; caller price args in schema | source-verified | `src/farmbench/tools/registry/markets-specialty.ts:811-822` |
| Reachable | Requires a signed contract, real `lotId`, bounded quantity | source-verified | `markets-specialty.ts:900-911`; `lat.md/marketing-channels.md#Specialty contracts` |
| Executed | Handler resolves lot, seed chain, gates, then settles | source-verified | `markets-specialty.ts:823-960` |
| Effective | Engine market prices the lot; caller price marks ignored; identity gates gate cash | source-verified | `markets-specialty.ts:816,894-899`; `specialty-contracts.ts#identityPreservedSettlementCents:361`, `#maltingBarleySettlementCents:517` |
| Observable/recoverable | `UNKNOWN_LOT`, lien release, identity failures with enabling tools | source-verified | `markets-specialty.ts:900-960,1141,1498` |
| Settled/durable | One cash/inventory posting; byproduct and sale gates shared | source-verified | `markets-specialty.ts:912-960` |
| Repeatable/economical | Second lot/cycle possible; profit unproven | not re-probed | — |

## Trace

- **Tool/schema:** `settle_specialty_contract` (lotId, quantity, optional price marks accepted-but-ignored).
- **Registration/availability:** `M/A/E`.
- **Handler:** `markets-specialty.ts` invoke → settlement helpers.
- **Engine mutation:** inventory decremented, cash/receivable posted.
- **Scheduler/Night caller:** contract delivery deadlines surface via `namedDeadlines`; delivery misses at Night.
- **Persisted state/invariants:** contract settledLotIds, inventory, ledger.
- **Observation/alert:** delivery deadline with `settle_specialty_contract` enabling tool.
- **Ledger/NAV:** specialty premium or failed-lot discount flows to cash; inventory leaves NAV.
- **Source symbol:** `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`, `#identityPreservedSettlementCents`, `#maltingBarleySettlementCents`.

## Verdict

Technically functional on read evidence: settlement is lot-bound, state-priced, and shares the sale gates. No caller-price mint was found in the traced region.
