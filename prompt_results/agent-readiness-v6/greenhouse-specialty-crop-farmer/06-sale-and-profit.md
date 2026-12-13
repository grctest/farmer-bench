# Stage 6 - Sale and profit

Do direct, spot and specialty outlets accept protected-crop lots under one grade and
standing regime, and can a 365-day protected cycle repay structure and line capital?

**Stage verdict: partially functional.** Technical sale support is functional;
economic viability is **not established** (GRH-01).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - direct | `sell_direct` in `src/farmbench/tools/registry/market-channels.ts:465` | source-verified | pass |
| Exposed - spot | `sell_spot` in `src/farmbench/tools/registry/markets-tool-sell-spot.ts:128` | source-verified | pass |
| Exposed - specialty | `sign_specialty_contract` (`markets-specialty.ts:372`) and `settle_specialty_contract` (`markets-specialty.ts:811`); `sign_marketing_contract` in the marketing registry | source-verified | pass |
| Reachable - direct | channel required (`UNKNOWN_CHANNEL`), direct/contract type only, crop accepted by the channel, certification gate (`CERTIFICATION_REQUIRED`), standing/contract-review blocks, positive finite quantity | source-verified | pass |
| Reachable - specialty | settlement requires a real `lotId` (`UNKNOWN_LOT`), lot product saleable, crop-share/lien gates, processor slot reservation requires buyer + deliverySlot | source-verified | pass |
| Executed - direct | matching lots by product/unit/quantity, requested-lot checks (`NO_SUCH_LOT`, unit mismatch), grade acceptance (`UNACCEPTED_GRADE`), cull-channel rule, fuel-lot gate; posts the sale and packing labour | source-verified | pass |
| Executed - specialty | quantity is capped at the lot and decremented; price marks to the engine market; caller price marks are accepted but ignored (`ignoredArgs`); malting branch selected by persisted contract, not a caller flag | source-verified | pass |
| Effective - grade | direct sale grade is `directSaleEffectiveGrade` from the lot; specialty settlement prices the lot's crop with its persisted grade; a caller grade cannot upgrade | source-verified | pass |
| Effective - standing/certification | buyer-standing block and active certification definitions gate direct channels; the specialty certification premium gate applies to settled cash | source-verified | pass |
| Settled / durable | lots are decremented/removed once, cash/receivables post through `postLedgerEntry`, graded shelf life and spoiled flags persist; NAV counts inventory at `valueCents` (`src/farmbench/engine/scoring.ts`) | source-verified | pass |
| Repeatable | a second crop/postharvest cycle uses the same line capacity and lot ids (graded id collision loop) | source-verified | pass |
| Economical - margin | no protected-cultivation enterprise budget or capital-repayment observation exists | source-verified | **gap - GRH-01** |
| Economical - fixed seed | no fixed-seed 365-day protected run exists or was executed | not established | not verified |

## Trace

- Public tools: `sell_direct`, `sell_spot`, `sign_specialty_contract`,
  `settle_specialty_contract`, `sign_marketing_contract`, `get_market_standing`.
- Registration: `market-channels.ts:465`, `markets-tool-sell-spot.ts:128`,
  `markets-specialty.ts:372,811`.
- Handler: `sell_direct` (`market-channels.ts`), `sell_spot`
  (`markets-tool-sell-spot.ts`), specialty handlers (`markets-specialty.ts`).
- Engine mutation: inventory lots, `finance.cashCents`, ledger, receivables/scheduled
  deliveries where the outlet schedules them, contract records.
- Scheduler/Night: delivery/pickup items; Night settlement closes the books
  (`src/farmbench/engine/labor-system.ts#runNightDomainPasses`).
- Observation: sale result data, `get_market_standing`, `get_postharvest_status`.
- Ledger/NAV: `cash`/`receivables`, `inventory`, `sales`; NAV via `scoreFarmRun`.

## Economic result

- **Technical support:** sale outlets exist with real gates; caller price authority is
  rejected or echoed.
- **Economic viability:** **not established.** Structure capital ($60,000 for a
  greenhouse acre, plus $900/night at the base closed rate, `PROTECTED_STRUCTURES` and
  `CLIMATE_ENERGY_CENTS`), line capital, and the 1.35x protected yield multiplier have
  no fixed-seed repayment evidence, and no margin view nets them. One seed or a
  generic reference cannot establish persona profitability.

## GRH-01 (High) summary

No protected-cultivation enterprise margin or capital-repayment observation exists, so
an agent cannot reconcile a protected season. See `findings-and-fixes.md#GRH-01`.
