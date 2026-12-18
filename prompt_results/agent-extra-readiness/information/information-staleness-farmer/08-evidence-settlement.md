# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that pre-expiry flagging protected decisions, or is the mechanic cosmetic?

## What works (source-verified)

- Determinism substrate is in place: `core/rng.ts#uniform` is stateless and seed-addressed; `core/canonical.ts#canonicalHash` pins state identity; `lat.md/simulation.md#Determinism` and `lat.md/design-decisions.md#Determinism first` describe the contract. A fixed `--seed 1` run is replayable in principle.
- The staleness mechanic is **live in code** (see [07-decision-effect.md](07-decision-effect.md)): refreshing imagery changes VRI settlement water; fresh/stale advice changes harvest, field-work and sale settlement. It is not cosmetic in implementation.
- Committed general references exist (`lat.md/testing.md#Golden runs` 24-tick canary, `docs/reference/scripted-year-baseline.json`, `lat.md/validity.md`), but none is a staleness-specific counterfactual.

## What is broken / missing

- **No committed fixed-seed staleness counterfactual.** There is no artifact/driver that runs a 365-day `--seed 1` season with refresh-on-alert versus ignore-alert and records the resulting VRI `effectiveMm` deltas, `FROST_RISK`/`LIGHTNING_WINDOW` gate firings, or `STALE_ADVICE` refusals. Per the prompt, "a metric that cannot change a decision is a finding" — here the metric *can* change a decision, but the benchmark publishes no observable evidence that it did, so a reviewer cannot distinguish live flagging from a cosmetic alert surface without reading source.
- Per operator constraint, **runtime behavior was not re-probed** (no tests, no dispatcher probe). All conclusions are static.

## How to fix

Add a committed, seed-pinned counterfactual artifact: a scripted driver that (a) buys imagery, lets it approach expiry, refreshes on `imageryAlerts`, applies the prescription, and records `vriSettlement`/`effectiveMm`; and (b) buys a frost/storm signal, lets it lapse, and records `STALE_ADVICE` versus fresh-signal gate outcomes. Publish the digest under `docs/reference/` with a `lat.md` backlink and a validity check that the two branches diverge. Exact related symbols in [findings-and-fixes.md](findings-and-fixes.md).
