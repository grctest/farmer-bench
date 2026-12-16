# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that pre-expiry flagging protected decisions, or is the mechanic cosmetic?

## What works

- Everything is deterministic from the clock and persisted records: alert ids, day counts and severity are pure functions, so a fixed-seed run reproduces exactly which warnings appeared and when.
- `get_imagery_status` and `get_advice` expose the computed expiry beside each record, giving an auditor the raw material for a before/after comparison.

## What is broken or missing

- No committed artifact measures the staleness path: no lens, golden or reference attempt prices acting on a fresh versus stale imagery/advice record (committed-artifact; `lat.md/scoring.md#NAV and counterfactual evidence`). The decision effect is code-argued, not measured.
- No full-year probe was run in this audit; no targeted test was indispensable.

## Evidence

- Source-verified determinism; committed-artifact lens registry.
