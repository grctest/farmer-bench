# Stage 7 — Dedup

Persona step: check that distinct events do not collide into one id or fan out into misleading duplicates.

## Source-verified

- `src/farmbench/core/ids.ts#uniqueNoticeId:182-187` delegates to `uniqueId:134-143`, which returns the base if unused, else the first free `-2`, `-3`, … suffix. Idempotent emitters such as `addNoticeOnce` (`machinery-system.ts`) and `lat.md/core-primitives.md#Identifiers` rely on this.
- `src/farmbench/engine/state/invariants.ts#assertUniqueIds` enforces unique ids across notice collections on validated ticks; `invariants.ts#assertStateInvariants` is live from `createRun`, `restoreRun`, `endPhase` and `runTick`.
- Emitters build bases from run coordinates (year/day/entity id/tick), e.g. `NOTICE-GROUNDED-${year}-${day}-${orderId}` (`machinery-system.ts:501`) and `NOTICE-AUTO-${year}-${day}-${index}` (`scheduler/index.ts:1871`), so two distinct events in one tick normally get different bases.

## Runtime probe (seed 1)

Synthetic burst of 150 unique bases produced 150 distinct ids, no collision. Suffixed duplicates were not injected in a probe; `uniqueId` semantics are source-verified.

## What works / what is broken

- **Works**: collisions are prevented and the invariant gate fails closed on a duplicate; distinct coordinate-based bases do not collapse.
- **Broken / missing**: one repeated base fans out into `-2`, `-3`, … variants — correct dedup, but because the suffix is unpadded, the id-sort order of a >9 fan-out is non-monotonic (stage 4). Also, `uniqueNoticeId` uses a *global scan* of the notice list per allocation, so a very large burst is O(n²); bounded in practice by the notice cap on state? Note: state notices are **not** capped by `MAX_OBSERVED_NOTICES`, so a long run with repeated bases can grow that cost.
- **Fix**: zero-pad suffixes (stage 4) and cache the used-id set per tick in emitters that add many notices at once. Do not add a state-level notice cap without a retention policy, since `noticeCount` is defined as `state.notices.length`.
