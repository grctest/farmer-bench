# Stage 1 — Orientation

Can the agent see which guild a release would suppress?

## Intended behavior

`lat.md/precision-agronomy.md#Beneficial insects` describes profile/guild pressure observability.

## What works now (source-verified)

- Pest pressure and scout advisories are reachable through `scout_field` (`src/farmbench/tools/registry/field-work.ts:515-540` region).

## What is broken or missing now

- **BIF-02:** no tool projects `BENEFICIAL_PROFILES` (`src/farmbench/engine/beneficials.ts:15`); observation and `get_field_status` omit active releases and expiry.

## Exact fixes

1. Add `get_beneficial_profiles` and an active-release block with `daysRemaining` to field reads.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
