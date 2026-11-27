# Stage 5 — Notice path

## Question

After a pivot, does each notice still mint a fresh id through `uniqueNoticeId`, and does that helper provide uniqueness beyond same-tick bases?

## Intended contract (docs)

`lat.md/core-primitives.md#Identifiers` (line 11): `uniqueNoticeId` "suffixes repeated notice bases so several notices emitted in one tick cannot collide at the uniqueness invariant." `lat.md/agent-readiness.md#V3 findings remediation` (line 65): "duplicate notice ids are deduplicated." This is explicitly the *already-fixed* same-tick collision, distinct from the cross-pivot recycled-id probe.

## What works

- `uniqueNoticeId` has a dense live-caller chain, so it is not an advisory seam. Import/call sites include `src/farmbench/engine/bin-entry.ts:119`, `farm-security.ts:163,261`, `bees.ts:1088`, `credit.ts:470`, `automation.ts:137`, `upkeep.ts:388`, `events.ts:273`, `livestock.ts:433,524`, `animal-enterprises.ts:242,287,399,561,642`, `finance-upkeep.ts:55`, `herd-health-programme.ts:204`, `succession.ts:98`, `labor-system.ts:339,397,427,522,953`, `manure-storage.ts:386`, `market-system.ts:431`, `machinery-system.ts:232,252,271,393`, `tools/registry/finance.ts:2021`, `finance-credit.ts:654,722`, `machinery-logistics.ts:478,482`, `inputs.ts:269`, `leases.ts:893,952`, `labor.ts:1317`, `livestock/registry-livestock-followups.ts:338,454`.
- Probe P3 confirms same-tick dedup: `uniqueNoticeId('NOTICE-000001', [{id:'NOTICE-000001'},{id:'NOTICE-000002'}])` → `NOTICE-000001-2`. The fix is real and observable.
- Notices are append-only in state (no production removal/splice found; display-only slices at `providers/prompt.ts:318` and `observability.ts:201`), so the generic `emit` mint at `src/farmbench/engine/effects.ts#emit:169` (`NOTICE-${String(state.notices.length + 1).padStart(6,'0')}`) is monotonic within a run and does not itself recycle.
- Regression tests exist: `tests/unit/engine/tier0-notice-id.test.ts:13-14` and `tests/unit/tools/w1b-livestock-tool-fixes.test.ts:78-79` pin the dedup behavior.

## What is broken or missing for an AI agent

- **`uniqueNoticeId` only dedups against the supplied current list.** Probe P3: with the colliding notice removed, `uniqueNoticeId('NOTICE-000001', [{id:'NOTICE-000002'}])` returns `NOTICE-000001` again. It guarantees no same-tick collision, not lifetime uniqueness. If any future seam removes notices, a base can be reissued and alias a prior notice.
- **Two notice-minting conventions coexist.** Most seams call `uniqueNoticeId` with a semantic base (`NOTICE-INPUT-ETA-0-1`, `SEC-<site>-<control>`), but `effects.ts:169` still uses the raw `length+1` numeric base. The doc's single promise ("several notices emitted in one tick cannot collide") is implemented by two different mechanisms.

## Fix

1. Keep `uniqueNoticeId` for same-tick dedup, but add a persistent monotonic notice sequence so a retired base is never reissued; route `effects.ts#emit:169` through the same allocator.
2. Add a regression test that a notice base removed from the list is still not reused within a run, if notice retention is ever introduced.

## Evidence citations

`--seed 1` probe `pivot.ts` P3 (`uniqueNoticeIdFresh 'NOTICE-000003'`, `uniqueNoticeIdCollisionSameTick 'NOTICE-000001-2'`, `uniqueNoticeIdAfterRemoval 'NOTICE-000001'`); `src/farmbench/core/ids.ts#uniqueNoticeId:128-133`; `src/farmbench/engine/effects.ts#emit:169`; `tests/unit/engine/tier0-notice-id.test.ts:13-14`; `lat.md/core-primitives.md#Identifiers`; `lat.md/agent-readiness.md#V3 findings remediation`.
