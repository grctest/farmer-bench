# Labour effect only

**Verdict: GUARDED.** Owner status changes capacity, not land or cash; no helper in this path mints an asset.

## Design intent

[[lat.md/livestock.md#Owner load and wellbeing]]: owner labour is "unpriced but bounded, with sustained overload raising slips and injury risk"; [[lat.md/community-welfare.md#Owner work capacity]] says a non-terminal status becomes an economic constraint through the labour factor, with `assign_task`, `delegate_work_order` and `hire_worker` as alternatives.

## Source trace (source-verified)

- `src/farmbench/engine/owner-lifecycle.ts:155-162` `ownerLaborFactor(lifecycle)`: `1` when active, `0` for retired/deceased, and `clamp(1 − severityPct/100, 0, 0.5)` while ill.
- `src/farmbench/engine/owner-lifecycle.ts:164-169` `requiredHiredCoverageShare` is `max(0, 1 − ownerLaborFactor)` — a coverage requirement, not a payment or asset grant.
- `src/farmbench/engine/owner-lifecycle.ts:135-152` `recordOwnerDeath` writes only lifecycle stamps; `succession.ts:114-116` records that the ownership-transfer machinery was removed.
- `src/farmbench/tools/registry/operations.ts:800-833` the death tool returns `status`, `runOver` and a notice with a named successor; no parcel/ledger mutation.
- `src/farmbench/engine/health.ts` / `wellbeing-system.ts` consume the factor through `isOwnerAvailableForWork` (documented in [[lat.md/community-welfare.md#Owner wellbeing]]); dispatcher blocks owner-only tools through `OWNER_CAPABILITY_TOOLS` with delegation alternatives.

## Observed state changes / rejection codes (source-derived)

- Retiring or dying reduces `ownerLaborFactor` to 0; illness reduces it to at most 0.5. The visible effect is reduced capacity/availability, not minted land or cash.
- An owner-only tool call under a blocked capability is rejected with a named code and `assign_task`/`delegate_work_order`/`hire_worker` hints (documented in [[lat.md/community-welfare.md#Owner work capacity]]); this is a guard, not a silent success.
- Score effect: labour loss can reduce realized production and therefore NAV indirectly; there is no direct NAV credit from `ownerLaborFactor` itself.

## Assessment

This path satisfies the prompt's guardrail: capacity changes only. No finding beyond the terminal-outcome naming issue recorded in [death-terminal.md](death-terminal.md).
