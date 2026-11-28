# Owner-hour conflict — readiness audit index

Scope: **off-farm work is bounded by the owner's available hours and injury state rather than stacking free time**, through public tools in a fixed-seed `--seed 1` season.

## Evidence convention (re-audit 2026-11-28)

- **[source-verified]** — direct read of current `src/`, live-caller chain named.
- **[runtime-probed]** — Node 26 `--experimental-strip-types` helper probe at seed 1; commands + outputs in stage docs.
- **[committed-artifact]** — `git blame`/commit id for the gap that was closed.
- No full 365-day dispatcher run (`bun` unavailable); no end-to-end call transcript claimed.

## Stage documents

1. [Orientation](01-orientation.md) — owner hours/injury and `record_ancillary_income` visibility.
2. [Healthy baseline](02-healthy-baseline.md) — real cash from off-farm wages.
3. [Hour conflict](03-hour-conflict.md) — `ownerHourConflict` on the live gate.
4. [Injury state](04-injury-state.md) — `isOwnerUnavailable` / `isOwnerAvailableForWork`.
5. [Zero hours](05-zero-hours.md) — unavailability collapses hours to zero.
6. [Zero wage](06-zero-wage.md) — `offFarmWageCents` for an unavailable owner.
7. [Refusal code](07-refusal-code.md) — `CAPACITY_EXCEEDED` vs `OWNER_CAPABILITY_BLOCKED`.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.
9. [Findings and fixes](findings-and-fixes.md) — severity-ranked, with now-fixed item.

## Verdict

**The cross-domain availability seam is now unified.** Commit `d65e9624` made `wellbeing-system.ts#isOwnerUnavailable` delegate to `owner-health.ts#isOwnerAvailableForWork`, so scheduler/labor and ancillary-income agree; a seed-1 runtime probe confirms parity. Wage-only refusal and zero wage are real. Three residual gaps: the unavailable wage-only call returns the documented `OWNER_CAPABILITY_BLOCKED` instead of the prompt-expected `CAPACITY_EXCEEDED`, an explicit `ownerHours: 0` lets unavailable owners settle custom-work cash, and the `offFarmWageCents` zero branch is redundant on the live wage-only path.

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/community-welfare.md#Owner work capacity`, `#Owner wellbeing`, `lat.md/error-model.md`.
