# Stage 5 — Uniqueness

## Question

Are duplicate alert ids collapsed without losing distinct alerts, or can duplicates crowd out distinct ones?

## Intended contract (docs)

`lat.md/tools.md#Observations` says notice volume is capped and terminal work orders filtered, but says nothing about alert-id uniqueness. `lat.md/core-primitives.md#Identifiers` documents `src/farmbench/core/ids.ts#uniqueNoticeId` as the dedupe for repeated notice bases so several notices in one tick cannot collide at the uniqueness invariant. `lat.md/invariants.md#Invariant hub` enforces uniqueness across id collections — for state entities, not observation alerts.

## What works

- Alert ids are namespaced by feed in the main paths (`event:${id}`, `work_order:${id}`, `cash_flow:payable_wall`, `ZONE_STRESS_ALERT:${field}:${zone}`, `domain:${name}`), so ordinary cross-feed collisions are rare.
- `src/farmbench/engine/observe.ts#recordChanges:2141-2162` keys deltas by id for `observationDelta`, giving stable added/changed/removed reporting when ids are unique.
- The seed-1 no-op season produced no duplicate-alert collisions in sampled observations.

## What is broken or missing for an AI agent

- **No dedupe at all.** `src/farmbench/engine/observe.ts#buildObservation:936-973` spreads every feed's output into `allAlerts` with no `Map`/`Set` by id. Derived probe with two `event:PROBE-DUP` entries carrying different messages: both survive in `Observation.alerts` (`dupIdsInAlerts` has two rows, `rawAlertIdsHaveDuplicates: true`). So the "collapse without losing distinct" half of the guarantee is false in the loss direction — nothing is collapsed — but also false in the crowding direction:
  - 30 duplicate low-severity alerts + 1 distinct critical zone alert → 31 raw alerts with only 2 unique ids;
  - after the `slice(-25)` prompt cap: 25 alerts, **all 25 duplicates**, critical zone alert absent (`promptDupIdCount: 25`, `promptCriticalZonePresent: false`).
- Because `AlertObservation` has no `requires`-to-id binding beyond free text, two alerts sharing an id can also make an "act on alert X" tool call ambiguous to a text-only agent.
- `uniqueNoticeId` (`core/ids.ts#uniqueNoticeId`) protects notices only; alerts get no equivalent, despite feeds (e.g. `WITHDRAWAL_ACTIVE:${herd.id}` from `buildZoneAlerts` and herd-health feeds) that can describe overlapping conditions under different ids, splitting one problem across multiple rows.

## Fix

1. Add a single dedupe pass in `buildObservation` before the final sort: group by `id`, keep the highest-severity row (ties: keep the one with `requires` set), and record `collapsedIds` for observability.
2. Namespace ids that can repeat across feeds (`domain:`, `herd:`, `pen:`) with the feed name, and add `src/farmbench/core/ids.ts#uniqueAlertId` mirroring `uniqueNoticeId`.
3. Add a regression test: two feeds emitting the same id cannot reduce the unique-alert count in a 25-slot prompt view, and the highest-severity row wins.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:936-973`, `#recordChanges:2141-2162`; `src/farmbench/core/ids.ts#uniqueNoticeId`; `src/farmbench/providers/prompt.ts#buildDayPrompt:323-325`; `--seed 1` probe fields `E_uniqueness`, `dupCrowding`.
