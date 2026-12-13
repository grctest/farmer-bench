# Stage 7 - Sale and profit

Can the resulting crop be sold through spot/direct/marketing outlets, and do
information costs reconcile to yield, cash, receivables, inventory and NAV?

**Stage verdict: partially functional.** Sale plumbing is functional; economic
viability is **not established** (F08-01, F08-02).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:128`), `sell_direct` (`market-channels.ts:465`), `sign_marketing_contract` (marketing registry) each registered once | source-verified | pass |
| Reachable - spot | unit-eligible lots, delivery scheduling args, truck/haul options validated (`sell_spot` schema in fallbacks) | source-verified | pass |
| Reachable - direct | channel required and must be direct/contract; crop accepted; certification gate (`CERTIFICATION_REQUIRED`); standing/contract-review blocks; positive finite quantity (`sell_direct`) | source-verified | pass |
| Reachable - marketing | contract terms published by `get_specialty_terms`; sign requires a valid contract/programme | source-verified | pass |
| Executed - direct | lot/unit matching (`NO_SUCH_LOT`, unit mismatch), grade acceptance (`UNACCEPTED_GRADE`), cull-channel rule, fuel gate, packing labour, ledger posting (`sell_direct`) | source-verified | pass |
| Executed - spot | settled price from the engine market with persisted grade; caller price args are ignored/rejected | source-verified | pass |
| Effective - grade | direct sale grade from the lot (`directSaleEffectiveGrade`); postharvest lots carry their settled grade; a caller label cannot upgrade | source-verified | pass |
| Settled / durable | inventory decremented once, cash/receivables posted, graded lots keep dated shelf life, NAV counts remaining lots (`src/farmbench/engine/scoring.ts#scoreFarmRun`) | source-verified | pass |
| Repeatable | a second cycle reuses fields and lines; trial/sensor/imagery ids are sequenced and spoilage is one-shot | source-verified | pass |
| Economical - information ROI | `get_value_of_information` is explicitly descriptive (costs and precision, no expected return); no settlement consumes sensor/subscription accuracy | source-verified | **gap - F08-02** |
| Economical - trial decision | no in-horizon trial can produce a decision (F08-01) | source-verified | **gap - F08-01** |
| Economical - fixed seed | no fixed-seed 365-day precision-agronomy run exists or was executed | not established | not verified |

## Trace

- Public tools: `sell_spot`, `sell_direct`, `sign_marketing_contract`,
  `get_market_standing`.
- Handler: `sell_spot` (`markets-tool-sell-spot.ts`), `sell_direct`
  (`market-channels.ts`), marketing contract handler.
- Engine mutation: inventory lots, `finance.cashCents`, ledger, receivables/
  scheduled deliveries, contract records.
- Scheduler/Night: delivery/pickup items; Night settlement
  (`src/farmbench/engine/finance-system.ts`, labor-system finance passes).
- Observation: sale result, market standing, field/trial readouts.
- Ledger/NAV: cash/receivables, inventory, sales; NAV through `scoreFarmRun`.

## Economic result

- **Technical support:** the full information-to-sale loop is implemented, with two
  High defects (trial decision impossibility and unverified VRI multiplier).
- **Economic viability:** **not established.** There is no fixed-seed run and no
  engine ROI view; sensor ($180-$650), subscription ($240-$600/year), imagery
  ($900-$1,800), prescription ($450) and trial fees are real cash costs whose return
  is agent-mediated only. One seed or a reference run would not establish it.
