# Owner-hour conflict farmer — readiness audit index

Scope: one narrow systems lens — **off-farm work is bounded by the owner's available hours and injury/illness state rather than stacking free time.**

## Evidence convention

All claims are **source-verified** with exact file/symbol and live-caller chains. **No runtime probe was run** (`bun` unavailable), so no `--seed 1` dispatcher call/response is claimed.

## Stage documents

1. [Orientation](01-orientation.md) — owner status, hours and enabling tool in observation.
2. [Healthy baseline](02-healthy-baseline.md) — wage-only settlement on a fit owner.
3. [Hour conflict](03-hour-conflict.md) — `ownerHourConflict` live application.
4. [Injury state](04-injury-state.md) — which availability predicate actually gates ancillary work.
5. [Zero hours](05-zero-hours.md) — unavailability collapsing available hours.
6. [Zero wage](06-zero-wage.md) — `offFarmWageCents` behavior.
7. [Refusal code](07-refusal-code.md) — observed-by-source refusal code for an unavailable owner.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.

## Verdict

**Partially works.** A fit owner settles wage cash, hours > 12 are refused, and an unavailable owner cannot book wage-only work with no cash posted. But the prompt's claimed `CAPACITY_EXCEEDED` code applies only to custom-work hour conflicts, the cited `isOwnerUnavailable` helper is **not** the live ancillary gate, and explicit `ownerHours: 0` lets an unavailable owner still settle custom-work cash.

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 High (two divergent owner-availability predicates), F2 High (wage-only unavailable returns `OWNER_CAPABILITY_BLOCKED`), F3 Medium (`ownerHours:0` bypass for custom work).

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/community-welfare.md#Owner work capacity`, `#Owner wellbeing`.
