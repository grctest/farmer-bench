# Stage 3 — Hour conflict

## Question

Does a request beyond the owner's available hours get refused rather than silently accepted?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Ancillary income:9-11` says `ownerHourConflict` "competes with farm chores" and that the phase cap is enforced cumulatively. `src/farmbench/engine/ancillary-income.ts:66-79` documents the job's fixed published schedule as a real conflict; `lat.md/tool-domains.md#Result codes:19-23` maps domain rejections to agent-visible `rejected` status; `lat.md/error-model.md#Tool result codes:13-19` lists the canonical code vocabulary.

## Observed `--seed 1` refusals

| Request | Code | `ownerHours` / `ownerHoursAvailable` | Cash delta | Source |
|---|---|---|---|---|
| baseline 7h (2 units + 5 off-farm) | `OK` | — | +6000c | stage 2 |
| `{...baseline, ownerHours:20}` | `CAPACITY_EXCEEDED` | 20 / 12 | 0 | probe `hourConflictExplicit` |
| `{rateCents:1000, units:2, offFarmHours:20, wageCentsPerHour:1000}` | `CAPACITY_EXCEEDED` | 22 / 12 | 0 | probe `hourConflictViaOffFarmHours` |
| convalescent owner, 12h | `OK` | — | +6000c | probe `convalescentHourBoundary.at12` |
| convalescent owner, 13h | `CAPACITY_EXCEEDED` | — | 0 | probe `convalescentHourBoundary.at13` |

In every refused case the probe's before/after snapshots are identical: `cashCents:10,000,000`, `customWorkAccountCents:0`, `ancillaryIncomeCents:0`, `notices:0` — the refusal short-circuits before `postLedgerEntry`.

## What works

- The boolean is genuinely applied on the live path: `src/farmbench/tools/registry/finance.ts#financeToolEntries:1812-1823` calls `ownerHourConflict(ownerHours, ownerHoursAvailable)` and returns `CAPACITY_EXCEEDED` with both hour values in `data` before any wage, cap or ledger math (1824-2008).
- The guard fires both when the handler-only `ownerHours` key is supplied and when the schema-visible `offFarmHours` pushes the default `ownerHours = units + offFarmHours` past 12 (`finance.ts:1811`).
- `CAPACITY_EXCEEDED` is a registered tool code (`src/farmbench/tools/tool-codes.ts:116`) so the dispatcher classifies the refusal as a domain rejection rather than a harness fault; a unit test already pins the 20h case (`tests/unit/engine/wave-i-certifications-programs.test.ts:434-438`).
- `src/farmbench/engine/ancillary-income.ts#ownerHourConflict:72-79` has a genuine live caller chain: `TOOL_REGISTRY` → `dispatcher.ts#invokeTool:1308` → `finance.ts#record_ancillary_income:1723` → line 1816. It is not merely a published helper.

## What is broken or missing for an AI agent

- **The threshold is a flat 12-hour constant, not farm chore demand.** `finance.ts:98` sets `OWNER_ANCILLARY_HOURS_AVAILABLE = 12`; nothing consults scheduled owner hours, `src/farmbench/engine/wellbeing-system.ts#SUSTAINABLE_DAILY_HOURS:12` (10h), `ownerCapacityMultiplier:387-399`, or `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:74-76`. The doc's "competes with farm chores" (`enterprise-economics.md:11`) and the helper comment's "peak week" (`ancillary-income.ts:66-70`) are not modeled.
- **Partial capacity is ignored.** With `ownerInjury.severity:2`, `recoveryDaysRemaining:10`, the status tool reports `capacityMultiplier:0.29` and `condition:'recovering'`, yet 12 off-farm hours are accepted and 13 refused — the same boundary as a fully fit owner (probe `convalescentHourBoundary`).
- **The explicit-hour half of the guard is invisible to native callers.** The provider schema omits `ownerHours` (stage 1); only the `offFarmHours` route can be driven by a schema-following agent, and even that route cannot carry a wage (stage 2).

## Fix

1. Replace `OWNER_ANCILLARY_HOURS_AVAILABLE` with a state-derived `availableOwnerHours = 12 * ownerCapacityMultiplier(seam)` minus scheduled owner-hour demand from `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`, and pass it to `ownerHourConflict` at `finance.ts:1816`.
2. Publish that value in `buildObservation`'s `offFarm` view and in the rejection `data` (already partially done at `finance.ts:1821`).
3. Add `ownerHours` to the generated schema and a `--seed 1` regression that a recovering owner with `capacityMultiplier:0.29` is refused above the reduced hour budget, not 12.

## Evidence citations

`src/farmbench/tools/registry/finance.ts#OWNER_ANCILLARY_HOURS_AVAILABLE:98`, `#record_ancillary_income:1801-1823`; `src/farmbench/engine/ancillary-income.ts#ownerHourConflict:66-79`; `src/farmbench/engine/wellbeing-system.ts#SUSTAINABLE_DAILY_HOURS:12`, `#ownerCapacityMultiplier:386-399`; `src/farmbench/engine/scheduler/capacity.ts:74-76`; `src/farmbench/tools/tool-codes.ts:116`; `--seed 1` probes `hourConflictExplicit`, `hourConflictViaOffFarmHours`, `convalescentHourBoundary`; `lat.md/enterprise-economics.md#Ancillary income:7-11`.
