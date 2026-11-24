# Stage 7 — Profit

A fixed-seed 365-day year must reward smart elevator choice and punish bad delivery through net price.

## Intended behavior

Prompt §7 and `lat.md/scoring#NAV and outcomes` require the destination decision to pay in a profitable reference year.

## What works now (source-verified)

- **F-10 still-open (partial):** `docs/reference/scripted-year-baseline.json:18-43` reports seed 1 −478,835c with `profitable: false` (unprofitable), seeds 2/3 +945,707c/+1,469,650c with `profitable: true`; `scripts/check-reference-year.ts:13,40-55` keeps the 1-cent constant only as the published-flag threshold and checks both directions.

## What is broken or missing now

- **Residual:** no `elevator_matrix_year` driver/band exists in `src/farmbench/runner/lifecycle-drivers.ts` (source-verified), so "chosen buyer beats worst buyer on seed 1" is not asserted. Destination ranking now reaches cash (F-03 partial), but the persona-specific payoff comparison was a v3 probe result and was not re-probed.

## Exact fixes

1. Add an `elevator_matrix_year` driver/band with a seed-1 chosen-vs-worst-buyer cash assertion.

## v3 finding status: still-open (partial)

F-10 — **still-open (partial)**: published flags are now verified bidirectionally, but seed 1 remains unprofitable and no elevator-matrix band exists (`docs/reference/scripted-year-baseline.json:18-43`; `CHANGELOG.md:3`).

*v3 fixed-seed probes were not re-run in v4; baseline figures read directly from the committed artifact.*
