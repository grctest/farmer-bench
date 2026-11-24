# Stage 5 — Wet-grain risk

Mycotoxin risk, silo heating and advancing wet-holding clocks must be observable and punishing.

## Intended behavior

`lat.md/crop-operations#Hauling and storage` describes mycotoxin, silo heating and wet-holding clocks that shrink inventory nightly.

## What works now (source-verified)

- `advanceWetHoldingClocks` and `siloHeatingRisk` notices remain wired in `src/farmbench/engine/market-system.ts`; `src/farmbench/engine/storage-logistics.ts` computes heating risk. **F-03 working.**

## What is broken or missing now

- **D-07:** no `wetHoldingHours` stamp in `src/farmbench/engine/crop-completion.ts` (grep-verified); a harvested lot left in the yard has no wet-holding clock, only generic open-air decay.
- **D-08:** mycotoxin remains fixed-temperature/slow with no pre-sale published index (source-verified; no post-v3 fix found).
- **D-10:** starter bin cannot hold the whole lot, so the agent cannot start clocks for all of it (stage 3).

## Exact fixes

1. Stamp `wetHoldingHours`/`wetHoldingLimitHours` on wet harvest lots in `crop-completion.ts`.
2. Publish a per-lot mycotoxin index in a storage-status/observation tool with a two-band suspect/sample rule.
3. Allow partial bin moves (D-10).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
