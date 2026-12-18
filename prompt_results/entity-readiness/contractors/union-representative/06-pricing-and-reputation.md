# Stage 6 - Pricing and reputation

**Stage question (section 3.6):** verify the 5,000c fee debits once on a valid request (the cheapest specialist), that accuracy 0.80 and bias 0.06 shape advice quality, and that the conflict posture is honest. Check the fee is not caller-adjustable and that cancellation or failure never mints cash back or leaves a phantom debit.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())` (cash 10,000,000c); horizon 365 days. Source-only; runtime **not re-probed**.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Exposed | Fee is the catalog fee | `SPECIALISTS.union_rep.costCents = 5_000` (`consultation.ts` :77-84); cheapest of the six | source-verified |
| Reachable | Fee not caller-adjustable | Neither schema declares a fee/cost argument (`registry/consultation.ts` :67-163, :365-375); `feeCents` derives from `SPECIALISTS` only (:463-474) | source-verified |
| Executed | One debit | `postLedgerEntry(..., [{professional_fees debit 5000},{cash credit 5000}])` once per accepted request (`consultation.ts` :523-539); `postLedgerEntry` validates balance and accounts (`ledger.ts` :150-266) | source-verified |
| Executed | Cash updated in the same state | `finance.cashCents = accountBalanceCents(ledger,'cash')` (:543-547); the invariant requires ledger cash == `finance.cashCents` (`invariants.ts` :247-251) | source-verified |
| Effective | Accuracy/bias shape quality | `skill = accuracy * briefQuality`; `confidence` subtracts `bias` and adds the draw band (`consultation.ts` :621-631). `union_rep.conflict` is false, so `biasShift = 0` (:635-636): bias lowers confidence but never tilts the suggestion bucket | source-verified |
| Effective | Conflict posture | `conflictOfInterest: false` persisted from `SPECIALISTS` (:518); `conflictNoted` is written only when `specialist.conflict` (:705). No `COUNTERPARTY` key exists for the union rep (`reputation.ts` :16-40) | source-verified |
| Observable | Fee and bands visible | Status returns `costCents/lagDays/accuracy/bias/conflict/topics` (`registry/consultation.ts` :226-237); pending alert carries `costCents` (`consultation.ts` :1440) | source-verified |
| Settled | Cancel is a true reversal or disclosed forfeiture | Before arrival: professional_fees credit / cash debit of the same fee (`consultation.ts` :1546-1564) and record removed. On/after arrival: losses debit / professional_fees credit, cash unchanged (:1565-1576). No path credits cash without removing the fee expense | source-verified |
| Settled | No mint | Refund cash equals the original 5,000 credit; forfeiture posts no cash leg. `postLedgerEntry` rejects unbalanced entries (`ledger.ts` :175-191) | source-verified |
| Settled | No phantom debit | The record is appended in the same state as the posting; a rejected invariant means the dispatcher does not commit the next state (`dispatcher.ts` :1618-1639) | source-verified |

## Complete trace

- **Public tool:** `consult_union_rep`, `manage_consultation` (`registry/consultation.ts` :59-163, :358-412).
- **Registration/availability:** `TOOL_REGISTRY` (`registry.ts` :844), `M/A/E`.
- **Dispatcher:** `invokeToolCore` (`dispatcher.ts` :1084); schema (:1361-1381); invariant gate (:1618-1639).
- **Handler:** `requestConsultation` (`consultation.ts` :367-586); `cancelConsultation` (:1529-1645).
- **Engine mutation:** record + ledger + cash (:507-547); cancel reversal (:1579-1604).
- **Night caller:** `advanceConsultationNight` (`finance-system.ts` :184) - no fee movement.
- **Persisted state/invariants:** `ConsultationRecord.costCents`; `assertConsultationState` exact-fee check (`invariants-extra.ts` :1587-1592); cash/ledger parity (`invariants.ts` :247).
- **Observation/alert:** status and `consultationAlerts`.
- **Ledger/NAV:** `professional_fees` expense (`ledger.ts` :117); cash in NAV (`scoring.ts` :1291).
- **Symbols:** `SPECIALISTS`, `requestConsultation`, `cancelConsultation`, `postLedgerEntry`, `accountBalanceCents`, `assertConsultationState`.

## Reality vs intent

Pricing is honest and rigid: 5,000c, fixed, cheapest, not caller-adjustable, debited once, with a clean reversal before arrival and a disclosed forfeiture after. The accuracy/bias model is applied, but for a non-conflicted specialist the 0.06 bias only lowers confidence; it never steers the recommendation. The conflict flag is defensible under the engine's definition ("sells what it recommends"), yet a union representative is institutionally adverse to the farm's wage position and that interest is not modelled or disclosed anywhere - there is no counterparty, no standing and no conflict note.

The decisive economic fact is outside the fee mechanics: the 5,000c buys no positive outcome (UR-03). NAV falls by exactly 5,000 at booking and never recovers from any advice-driven benefit, because none exists.

## Findings

- **UR-03 (High)** - the 5,000c fee is economically dominated: no benefit path, only a possible payroll block.
- **UR-12 (Low)** - standing-neutrality and conflict posture are not documented.

## Stage verdict

**Partial.** Fee settlement and reversal are correct; the price is not justified by any value the advice can deliver.
