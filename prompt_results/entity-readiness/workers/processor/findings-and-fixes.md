# Findings and fixes: processor

No Critical, High or Medium finding was established from source. The processor loop passes every applicable gate for the single entity in the current catalog.

## PR-01 (Low) Per-processor reputation key is read but never written

- **Evidence class:** source-verified.
- **Evidence:** `processorReputationKey` builds `processor:<id>` (`src/farmbench/engine/reputation.ts:320-324`) and `resolveProcessorReputationKey` reads it (`:326-335`), but every writer goes through `recordProcessorStanding`, which writes only the base `processor` key (`:312-318`).
- **Why it matters:** per-processor differentiation silently falls back to one shared score; adding a second processor would attribute one's welfare to all.
- **Exact fix:** have `recordProcessorStanding` accept an optional `processorId`, write `processor:<id>` and mirror the base key, or delete the unused per-id path.
- **Positive regression:** two processors with different welfare histories report different standing.
- **Negative regression:** with one processor the base score is unchanged.

## PR-02 (Low) Positive welfare standing is flat regardless of margin

- **Evidence class:** source-verified.
- **Evidence:** `welfareScore >= 50` always yields `+1` (`src/farmbench/engine/reputation.ts:409-411`), while poor welfare scales down (`:412-416`).
- **Why it matters:** a borderline 50 is rewarded the same as an excellent 95, so the agent gets no signal to improve welfare above the threshold.
- **Exact fix:** scale the positive delta, e.g. `+1 + floor((score-50)/20)` capped at +3.
- **Positive regression:** a 90-welfare delivery raises standing more than a 55-welfare one.
- **Negative regression:** a 50-welfare delivery still moves by exactly +1.

## PR-03 (Low) Processor buyer-terms disclosure depends on elevator standing

- **Evidence class:** source-verified.
- **Evidence:** the buyer-terms slice is only built when `elevatorScore !== undefined && counterparties.length > 0` (`src/farmbench/engine/observe-views.ts:1491`).
- **Why it matters:** a run without elevator reputation hides processor standing from the observation tail even though it is used for pricing.
- **Exact fix:** build the processor sub-object independently of the elevator condition.
- **Positive regression:** processor standing appears with no elevator counterparty.
- **Negative regression:** the existing slice is byte-identical when elevator standing is present.

## PR-04 (Low) The processor key also absorbs ecosystem clawbacks

- **Evidence class:** source-verified.
- **Evidence:** `recordProcessorStanding` is called from the ecosystem permanence clawback (`src/farmbench/tools/registry/programs.ts:1258-1283`) as well as welfare (`src/farmbench/engine/reputation.ts:404-417`).
- **Why it matters:** a program-compliance penalty lowers processor sale price and terms even though the processor did nothing; the key conflates two relationships.
- **Exact fix:** use a distinct `ecosystem`/`regulator`-linked key for program clawbacks, or document the deliberate coupling.
- **Positive regression:** a clawback no longer changes `get_market_standing` processor multipliers.
- **Negative regression:** welfare findings still move the processor score.
