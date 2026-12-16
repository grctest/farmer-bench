# Stage 7 - Profit

Verdict: **Not verifiable**. Evidence class: **source-verified arithmetic**; persona economics not established.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Population, planting, replant and valuation inputs are registered. |
| Reachable | pass | A stand can be planted, threatened and replanted. |
| Executed | pass | Engine paths traced. |
| Effective | partial | Establishment factors apply, but default thin-stand detection is inert and SKU identity is caller-trusted on the zoned path. |
| Observable / recoverable | pass | Warnings and replant advice are visible. |
| Settled / durable | pass | Seed debit and stand value persist. |
| Repeatable / economical | **not established** | No fixed-seed tuned-vs-default population lane exists.

## Reconciliation

- Seed: input cost per unit.
- Machine/operator time, fuel/wear: scheduler.
- Establishment loss and replant: agronomy factors.
- Yield and NAV: `growingCropValueCents`, `computeNav`.

## Result

- Technical support: **partial**.
- Economic viability: **not established**; the population decision cannot be shown to pay without catalog defaults driving the alerts.
