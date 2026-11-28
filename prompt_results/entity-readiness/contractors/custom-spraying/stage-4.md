# Stage 4: Booking, lead time and capacity

This document audits the **booking, lead time and capacity** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Handler | `hire_contractor` `machinery.ts:2015-3097` — service/field validation `:2025-2104`, acres integer `:2165-2188` | source-verified |
| Booking | `bookContractor` `engine/contractor-capacity.ts:352-415`: offered rate ignored for allocation; `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` from `nextWeekWithCapacityFor` (`:238-260`); 9-week candidate scan at `:400-402` | source-verified |
| Crew days | `crewDays = max(1, ceil(acres/10))` `machinery.ts:2317,2519` | source-verified |
| Persistence | `contractor_booking` scheduled item `machinery.ts:2448-2487` with week/service/acres/locked cost; `bookedCrewDaysForWeek:495-522` avoids double-counting | source-verified |
| Horizon | `startWeek > currentWeek+8` refusal `machinery.ts:2319-2351` | source-verified |

## Gate assessment

Gate failure(s): SP-Q9 — see findings-and-fixes.md.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Handler | `hire_contractor` | source-verified |
| Booking | `bookContractor` | source-verified |
| Crew days | `crewDays = max(1, ceil(acres/10))` | source-verified |
| Persistence | `contractor_booking` | source-verified |
| Horizon | `startWeek > currentWeek+8` | source-verified |

## Findings raised by this stage

SP-Q9
