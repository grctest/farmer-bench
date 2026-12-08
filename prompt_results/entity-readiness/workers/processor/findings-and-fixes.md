# Findings and fixes: processor

No Critical, High or Medium finding was established from source. The processor loop passes every applicable gate for the single entity in the current catalog.

## PR-01 (Low) Per-processor reputation key is read but never written

- **Evidence class:** source-verified.
- **Evidence:** `processorReputationKey` builds `processor:<id>` (`src/farmbench/engine/reputation.ts:320-324`) and `resolveProcessorReputationKey` reads it (`:326-335`), but every writer goes through `recordProcessorStanding`, which writes only the base `processor` key (`:312-318`).
- Re-verified: `src/farmbench/engine/reputation.ts:312-335` (source-verified). The input-supplier authority at `:371-401` shows the mirroring pattern this key lacks.
- **Why it matters:** per-processor differentiation silently falls back to one shared score; adding a second processor would attribute one's welfare to all.
- **Exact fix:** have `recordProcessorStanding` accept an optional `processorId`, write `processor:<id>` and mirror the base key, or delete the unused per-id path.
- **Positive regression:** two processors with different welfare histories report different standing.
- **Negative regression:** with one processor the base score is unchanged.

## PR-02 (Low) Positive welfare standing is flat regardless of margin

- **Evidence class:** source-verified.
- **Evidence:** `welfareScore >= 50` always yields `+1` (`src/farmbench/engine/reputation.ts:409-411`), while poor welfare scales down (`:412-416`).
- Re-verified: `src/farmbench/engine/reputation.ts:404-417` (source-verified).
- **Why it matters:** a borderline 50 is rewarded the same as an excellent 95, so the agent gets no signal to improve welfare above the threshold.
- **Exact fix:** scale the positive delta, e.g. `+1 + floor((score-50)/20)` capped at +3.
- **Positive regression:** a 90-welfare delivery raises standing more than a 55-welfare one.
- **Negative regression:** a 50-welfare delivery still moves by exactly +1.

## [INVALIDATED] PR-03 (Low) Processor buyer-terms disclosure depends on elevator standing

- **Evidence class:** source-verified.
- **Evidence:** the buyer-terms slice is only built when `elevatorScore !== undefined && counterparties.length > 0` (`src/farmbench/engine/observe-views.ts:1491`).
- **Why it matters:** a run without elevator reputation hides processor standing from the observation tail even though it is used for pricing.
- **Exact fix:** build the processor sub-object independently of the elevator condition.
- **Positive regression:** processor standing appears with no elevator counterparty.
- **Negative regression:** the existing slice is byte-identical when elevator standing is present.
- **Invalidation reason:** the claimed failure is unreachable. `elevatorScore` is `elevatorStanding.score`, a `number` returned by `getBuyerStanding` (never `undefined`) at `src/farmbench/engine/observe-views.ts:785-787`, and `counterparties` is never empty because the reputation graph is pre-seeded (`src/farmbench/engine/reputation.ts:483-491`). The `!== undefined` guard is dead code, not a hidden-standing risk. Residual (cosmetic) cleanup: drop the dead guard.

## PR-04 (Low) The processor key also absorbs ecosystem clawbacks

- **Evidence class:** source-verified.
- **Evidence:** `recordProcessorStanding` is called from the ecosystem permanence clawback (`src/farmbench/tools/registry/programs.ts:1258-1283`) as well as welfare (`src/farmbench/engine/reputation.ts:404-417`).
- Re-verified: `src/farmbench/tools/registry/programs.ts:1258-1266` and `src/farmbench/engine/reputation.ts:404-417` (source-verified). Note the coupling is documented as deliberate at `src/farmbench/engine/reputation.ts:306-311` ("every welfare, clawback and processor-facing consequence writes the same keyed record"), so this stays Low as a design observation, not a defect. Fix assessment: **Needs improvement** - a separate `ecosystem` key would have no reader in the buyer-standing authority (`src/farmbench/engine/buyer-standing.ts:38-54`), silently dropping the consequence; prefer documenting the coupling in the agent-facing docs or attributing the clawback in the standing record's reason.
- **Why it matters:** a program-compliance penalty lowers processor sale price and terms even though the processor did nothing; the key conflates two relationships.
- **Exact fix:** use a distinct `ecosystem`/`regulator`-linked key for program clawbacks, or document the deliberate coupling.
- **Positive regression:** a clawback no longer changes `get_market_standing` processor multipliers.
- **Negative regression:** welfare findings still move the processor score.

## New findings (enhancement pass)

## NEW-01 (Low) `send_to_processing` reports a standing delta computed from two different authorities

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/markets.ts:1789-1798`, `src/farmbench/engine/buyer-standing.ts:115-118`, `src/farmbench/engine/reputation.ts:158-163`.
- **Why it matters:** `processorStandingBefore` is `processorStanding.score`, the *blended* buyer score (raw reputation averaged with delivery standing when a delivery standing exists), while `processorStandingAfter` is read with `getReputationScore`, the *raw* reputation score. When `marketSalePaths.counterpartyStanding['processor']` is non-null the published `processorStandingDelta` mixes two scales and can report a large negative delta for a `+1` welfare change (e.g. reputation 50, delivery 90: before 70, after 51, delta -19). The agent is misled about whether its welfare handling improved processor standing.
- **Exact fix:** read both before and after from the same authority - either both raw (`getReputationScore`) or both blended (`getBuyerStanding(...).score` recomputed after the write). Publish `processorStandingDelta` only from the matched pair; keep the blended value in a separately named field.
- **Positive regression:** with a non-null processor delivery standing, a welfare-met delivery reports `processorStandingDelta: +1`.
- **Negative regression:** with no delivery standing the reported delta is unchanged from today.

## Enhancement pass summary

- PR-01: Confirmed (Low) - `src/farmbench/engine/reputation.ts:312-335`.
- PR-02: Confirmed (Low) - `src/farmbench/engine/reputation.ts:404-417`.
- PR-03: Invalidated (Low) - dead guard; `elevatorScore` is always a number at `src/farmbench/engine/observe-views.ts:785-787`.
- PR-04: Confirmed (Low, documented design) - `src/farmbench/tools/registry/programs.ts:1258-1266`.
- NEW-01: New (Low) - mismatched before/after standing authority in `send_to_processing`.
