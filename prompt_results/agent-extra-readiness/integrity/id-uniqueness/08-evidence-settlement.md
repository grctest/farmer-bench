# Evidence and settlement

## What the loop needs

A fixed-seed 365-day year with a sell/re-buy pivot should show no collisions, or record any recycled id at settlement. If a full year cannot be run in the audit environment, use committed seed-1 reference artifacts plus short probes and say so.

## Committed seed-1 year artifacts (read, not rerun)

- `docs/reference/scripted-year-baseline.json`: `driver: scripted_farm_year`, `ruleset: standard`, `days: 365`, seeds 1/2/3. Seed 1: `outcome: completed`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `finalHash: 362bcd64…5fec`. The artifact records score and hash only; it carries no id sets and the scripted driver does not perform a sell/re-buy pivot.
- `realism/bench/bench.json` is the tick-benchmark payload, not an id-set artifact.
- No committed artifact records "recycled ids at settlement", and none can answer the pivot question directly.

## Short fixed-seed pivot evidence (seed 1)

- Baseline → sell layer (all) → re-buy layer → buy/sell/re-buy used machine → `assertStateInvariants` passed after every step; `stateUniquenessChecks` remained `unique: true` for all 20 rows.
- `stateProbeAudit` uniqueness row remained `ok: true, '20 collections unique'`.
- The only cross-collection overlap (`home_place_40` parcel/lease) is present at opening and is not introduced by the pivot.
- The latent machine-id recycle was found only by a synthetic reference-cleanup check (see [04-re-buy-pivot.md](04-re-buy-pivot.md) and F1), not by the normal sell/re-buy path.

## Limitation recorded

A full 365-day live dispatcher run was **not** executed: the environment costs ~10 s+ per simulated day (~1.5 h+ for 365 days). This report therefore uses a fixed-seed (`seed 1`) short pivot probe, source verification, and the committed seed-1 reference artifact. The conclusion "no recycled ids in the twelve collections over a year" is supported by source analysis (high-water / reference scanners) plus short probes, not by a full-year live trace; the notice/`effects.emit` and machine-reference-recycle defects are independent of horizon length and were reproduced directly.

## What is broken / missing for an AI agent

- The year-scale evidence pipeline publishes hashes and NAV, not per-collection id sets or an id-collision ledger, so an operator cannot prove from settled artifacts that no id was recycled during a scored year.
- `stateProbeAudit`/`stateUniquenessChecks` are available on the Integrity desk read paths but are not stamped into settlement evidence.

## Evidence class

`committed-reference` + `runtime-probed` (seed 1 short) + `source-verified`.
