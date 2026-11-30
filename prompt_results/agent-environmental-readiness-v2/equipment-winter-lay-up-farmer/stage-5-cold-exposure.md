# Stage 5 — Cold exposure (winter-lay-up farmer)

Verdict: **Saturates after six nights** (`F-04`).

## What works

- **[S]** `applyMachineColdExposure` (`machinery-system.ts:1688-1746`) reduces condition/resale for unstored machines based on how far the night is below freezing and the fuel-driven risk; it writes `coldExposureCount`.
- **[S]** Covered or laid-up machines are skipped (`:1717`), so neglect — not mere passage of winter — causes the loss.

## What is broken / missing for an AI agent

- **[S]** `F-04`: `loss = exposureCount >= 6 ? 0 : machineColdExposureLossPct(...)` at `:1733` — after six freezing nights an exposed machine takes no further damage. Eligibility is limited to fuel-regime or `winterExposureEligible` machines (`:1712-1713`), so many idle implements never degrade at all.

**Fix:** use a diminishing positive loss beyond night six and widen eligibility; publish `coldExposureCount` and `remainingExposureNights`.

## Evidence

[S] `src/farmbench/engine/machinery-system.ts:1688-1746`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Saturates after six nights (`F-04`)** against current source: stage 'Cold exposure'. Governing symbols re-verified in `src/`: `COLD_WEAR_MULTIPLIER`, `sellAutomationAsset`, `workWindowGateForOrder`. Leading caveat: [High] `applyMachineLayUp` is still private and the six-night cold-loss cap remains.
