# Stage 3 - Purchase exposures

Verdict: **works**. All four tools are exposed, routed and debit cash for real.

## What the stage promises

`buy_sensor`, `subscribe`, `scout_field_visit` and `run_strip_trial` are
exposed, routed and real cash debits under a fixed seed.

## What the code does

- Registration: `src/farmbench/tools/registry.ts:145` spreads
  `infoEconomyToolEntries`, so every tool below is dispatcher-routed by name.
- `buy_sensor` (`src/farmbench/tools/registry/info-economy.ts:274-410`):
  catalog validation, field/cap/duplicate/funds/hours gates, `payCash`,
  `addOwnerHours`, writes both sensor stores.
- `subscribe` (452-550): catalog validation, `ALREADY_ACTIVE`/limit/funds/hours
  gates, `payCash`, `addOwnerHours`, persists `subscriptionRecords`.
- `scout_field_visit` (586-763): field/focus validation, funds/hours gates,
  `payCash`, `addOwnerHours`, persists an info-network scouting record and a
  field scouting observation with a treatment verdict.
- `run_strip_trial` (around 920-1012): field/crop/design validation,
  `MAX_STRIP_TRIALS` = 12, `payCash`, `addOwnerHours`, persists the trial to
  `info.stripTrials` and mirrors `state.stripTrials`.
- All four are phase-permitted in the phase they declare (`*` or `M/A/E`) and
  reject insufficient cash before charging.

## What works

- Each tool is a real state mutation with a ledger entry; none is notice-only.
- Failures return stable codes (`INSUFFICIENT_FUNDS`, `NO_OPERATOR`,
  `UNKNOWN_FIELD`, ...) and write nothing.

## Notes

- `scout_field_visit` has a free sibling `scout_field`
  (`src/farmbench/tools/registry/field-work.ts:698`) that charges nothing -
  see IR-01.
- Runtime: **not re-probed**.
