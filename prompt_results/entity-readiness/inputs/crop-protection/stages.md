# Stages — crop protection SKUs

## Scope

See `prompts/plan-prompt/input-08-crop-protection.md`. Every stage is re-derived from current source; no runtime probe was run.

## Gate matrix

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| 1 [Identity and catalog](stage-01-identity-and-catalog.md) | Pass | Pass | n/a | Pass | Pass | n/a | Pass |
| 2 [Purchase and inventory](stage-02-purchase-and-inventory.md) | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 3 [Application mechanics](stage-03-application-mechanics.md) | Partial (F-CP1) | Pass | Pass | Pass | Pass | Pass | Pass |
| 4 [Best and worst use](stage-04-best-and-worst-use.md) | Pass | Pass | Pass | Pass | Pass | Pass | Partial (F-CP2, F-CP3) |
| 5 [Enterprise interaction](stage-05-enterprise-interaction.md) | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 6 [Observation and alerts](stage-06-observation-and-alerts.md) | Pass | Pass | Pass | Pass | Partial (F-CP2) | Pass | Pass |
| 7 [Failure modes and recovery](stage-07-failure-modes-and-recovery.md) | Pass | Pass | Partial (F-CP3, F-CP4) | Pass | Partial (F-CP4) | Pass | Pass |
| 8 [Profit and repeatability](stage-08-profit-and-repeatability.md) | Pass | Pass | Pass | Pass | Pass | Pass | Partial (economics not evidenced) |

## Stage outcomes

- 1: **Fully functional** (catalog identity, units, provenance, state-derived price).
- 2: **Fully functional** (at-most-once cash debit, integer units, next-morning lead time, non-destructive rejects).
- 3: **Partially functional** — the spray mechanically settles, but the boundary alias pre-check is incomplete (F-CP1).
- 4: **Partially functional** — over/under-rate and burn effects are live, but expiry is not time-based (F-CP2) and duplicate booking is partly open (F-CP3).
- 5: **Fully functional** (spray state reaches agronomy, yield/quality and pest settlement).
- 6: **Partially functional** (resistance/window/inventory observations exist; shelf-life/expiry is not disclosed — F-CP2).
- 7: **Partially functional** (most refusals are specific and non-destructive; F-CP3 and F-CP4 weaken two failure paths).
- 8: **Partially functional** (technical loop repeats and invariants hold in source; economics not evidenced).

## Evidence class

Every stage is `source-verified`; `runtime-probed` is not claimed. See [verification.md](verification.md) for the anchor check.
