# Stage 7 - Profit

Verdict: **Not verifiable** (and currently distorted by a NAV mint). Evidence class: **source-verified arithmetic**.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Plant, graze, terminate, status tools are registered. |
| Reachable | pass | A companion can be planted and grazed. |
| Executed | pass | Engine paths mutate state. |
| Effective | **fail** | Grazing credits feed value and manure that the herd never consumed (stage 3), so measured profit is inflated.
| Observable / recoverable | pass | Status reports the bout details.
| Settled / durable | **fail** | Inflated reserves persist into NAV.
| Repeatable / economical | **not established** | The mint prevents any honest economic comparison.

## Reconciliation

- Companion seed: debit (stage 2).
- Grazing labour: 0.4 c/kg/ha debit versus 30 c/kg feed credit (stage 3).
- Manure/nutrient return: double-counted to field and herd (stage 5).
- Competition: `intercropFactor` for 60 days (stage 6).
- Termination timing, yield, NAV: `terminateIntercrop`, `computeNav`.

## Result

- Technical support: **partial**.
- Economic viability: **not established**; the mint must be fixed before any profit claim is meaningful.
