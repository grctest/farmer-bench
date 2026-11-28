# Stage 5 — Outcome

**Stage verdict: evidence gap.** **Evidence: committed-artifact / runtime-probed (blocked).**

Intent: `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun unavailable; Node aborts on `bun:` imports). No non-crop claim entry in `docs/reference/scripted-year-baseline.json`; no lens in `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`).
- Source symbols inspected: `tools/registry/insurance.ts:1067-1084` (duplicate guard), `:1130-1165` (single balanced posting); `engine/non-crop-insurance.ts:598-603` (unbounded branch — F-01).

A single cash posting and `ALREADY_FILED` guard are source-verified, but no artifact proves a bounded indemnity or a rejected duplicate on seed 1 (F-04).
