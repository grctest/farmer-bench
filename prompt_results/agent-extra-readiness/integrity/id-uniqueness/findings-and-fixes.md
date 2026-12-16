# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: length-derived id families can re-mint a suffix after the array shrinks

- Where: numerous mint sites use `array.length + 1`, e.g. `SCHED-${state.scheduled.length + 1}` (`src/farmbench/tools/registry/markets.ts` line 400; also `tools/livestock/registry-livestock-depth.ts` line 837, `tools/livestock/registry-livestock-sales.ts` line 2336, `tools/registry/programs.ts` lines 691/1049), `IMG-…-${orders.length + 1}` (`engine/imagery.ts` line 200), `SP-…` (`tools/registry/operations.ts` line 299; `tools/work-order-planning.ts` line 99), `AM-…` (`engine/soil-amendments.ts` lines 310/465), `VAL-…` (`engine/value-added-processing.ts` line 758), `CERT-…` (`tools/registry/certification.ts` line 154), `VIOL-…` (`engine/compliance.ts` line 1078).
- Chain: scheduled items are removed on settlement (`src/farmbench/engine/coop-system.ts` lines 212, 247, 631, 1095, 1276 and the Night settlement passes) → `state.scheduled.length` falls → a later `place_limit_order` mints an id already used by a settled item; imagery orders drop past 12 retained, spills are bounded, certifications and violations are pruned.
- Why it matters: the hub only checks uniqueness in the current state, so a recycled id can alias a persisted once-key, ledger memo or program marker that still names the old entity. Field/machine allocation already solves this with reference scanning and high-water marks (`core/ids.ts#nextMachineId`, `#nextSequenceAfter`).
- Fix: allocate every id family above the highest existing suffix (or a persisted high-water mark), e.g. `nextSequenceAfter('SCHED', taken, highWater)`; for the scheduled collection add a `scheduledHighWater` marker to state and validate it.

## F2 — LOW: notice uniqueness is only against the live list

- Where: `src/farmbench/core/ids.ts#uniqueNoticeId` → `uniqueId(base, notices)`; notices are bounded and dropped.
- Fix: prefer `stableNoticeId(eventKey)` for every notice (already the validity-boundary contract) so ids are content-derived rather than list-derived; keep `uniqueNoticeId` only for genuinely base-only notices.

## F3 — LOW: no committed pivot probe

- Where: no test or artifact snapshots id sets across a sell/re-buy pivot; the prompt's harness does not exist in the repo.
- Fix: add a scripted `--seed 1` probe that records id sets per validated tick, sells and re-buys, and asserts no previously-retired id reappears.

## F4 — LOW: cross-time identity is unrepresentable

- Where: ids are plain strings and the hub checks only the current state; there is no retirement log.
- Fix: persist a bounded retired-id set (or high-water marks per family) and have the hub reject an id at or below the high-water that is not in the live set.

## Verdict

The headline field/machine pivot is safe by construction. The remaining risk is the long tail of length-derived ids, invisible to the current invariant.
