# Stage 2 - Descriptive vs real

Verdict: **works**. `get_value_of_information` is read-only; the four purchase tools are the real ones.

## What the stage promises

`get_value_of_information` is descriptive only, and the real purchase tools live
in `infoEconomyToolEntries`.

## What the code does

- `infoValueToolEntries` (`src/farmbench/tools/registry/info-value.ts:95-214`)
  returns `{ state, code: 'OK', data: ... }` with the same `state` object it
  received - no ledger entry, no hours, no mutation
  (`src/farmbench/engine/state/types.ts` state is treated as immutable).
- The real purchase tools in `infoEconomyToolEntries`
  (`src/farmbench/tools/registry/info-economy.ts`):
  - `buy_sensor` (274-410) - `payCash` + `addOwnerHours`;
  - `subscribe` (452-550) - `payCash` + `addOwnerHours`;
  - `scout_field_visit` (586-763) - `payCash` + `addOwnerHours`;
  - `run_strip_trial` (around 920-1012) - `payCash` + `addOwnerHours`.
- `get_value_of_information` is registered in `infoValueToolEntries` and
  `infoEconomyToolEntries` are spread in `src/farmbench/tools/registry.ts:145-146`.

## What works

- The separation is clean: the readout never buys, the purchase tools never claim
  to be free.
- Each purchase returns the exact `costCents`/`ownerHours` it charged.

## Notes

- The readout is genuinely useful: it prices every real tool and shows the
  enabling tool name, so an agent can plan a spend.
- Runtime: **not re-probed**.
