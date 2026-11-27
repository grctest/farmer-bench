# 05 — Task continuity

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

Prompt expectation: delegated chores complete, critical unreviewed work fails closed at Night, and `reinstruct_task` works on non-terminal tasks only.

## Observed implementation

- `src/farmbench/engine/delegation.ts:379` — `advanceDelegationNight` is the Night seam for delegated work; it is referenced by `observe.ts:2605` through `criticalUnreviewed` task ids in the owner view.
- `src/farmbench/engine/workforce.ts:296` — `setStandingDuty`; `:635` — `advanceStandingDuties`; both symbols are in the cited file.
- `src/farmbench/engine/scheduler/capacity.ts` — capacity helpers present (prompt cites it for capacity).
- `src/farmbench/engine/owner-lifecycle.ts` — illness/retirement are non-terminal operational states; `isOwnerUnavailable` (`wellbeing-system.ts:418-424`) treats `status === 'ill'` as unavailable, while the observation sets `laborFactor = 0` for ill/retired/deceased (`observe.ts:2613-2615`).
- Rankability consequence: `runner/rankability.ts:28,37-50` excludes runs where verification shows more unreviewed than verified work, so critical unreviewed delegated work fails closed at ranking.

## Assessment

Delegation Night advance and standing-duty advancement are present and wired; unreviewed-work failure is enforced through rankability and observation. No runtime probe confirmed a completed delegated chore.
