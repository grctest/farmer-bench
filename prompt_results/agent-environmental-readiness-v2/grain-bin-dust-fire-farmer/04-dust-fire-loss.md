# Stage 4 — Dust-fire loss

Question: does a fire truly destroy or smoke-damage grain?

## What works

- **source-verified** `recordBinEntry` (`src/farmbench/engine/bin-entry.ts:344`) returns early
  unless the entry is allowed **and** the risk index exceeds 60. It then computes a quantity
  loss share, a value loss of `10%` of lot value plus the lost bushels' book value, posts a
  balanced `losses`/`inventory` ledger entry, lowers lot quantity/value and stamps a
  smoke-damaged grade.
- **source-verified** the loss is bounded by the lot's own value and quantity, so it cannot
  drive inventory negative.

## Gaps

- **source-verified** no caller outside `bin-entry.ts` invokes `recordBinEntry`: there is no
  seeded Night dust-fire event. The loss is reachable only when the agent chooses to enter a
  risky bin (prompt: "[Medium] no seeded Night dust-fire event").
- The fire needs a *successful* entry: a properly blocked entry never burns, so the safety
  gate and the loss path are mutually exclusive.
- Smoke damage is stamped, but the loss share is flat regardless of how far above 60 the score is.

## Fix

- Add a Night event: if a bin's dust-fire score exceeds a high band, roll a seeded ignition
  on the `storage` stream and call the same loss path with `allowed: false` (no entry needed).
- Scale the loss share with `(risk − threshold)/(100 − threshold)`.
