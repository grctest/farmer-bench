# Stage 5 - Profit

Does a fixed-seed hot dry period show a real honey and colony-health loss versus a watered counterfactual?

**Verdict: Not verifiable.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Water, feed and observation tools are available. |
| Reachable | Yes | Both arms (watered/unwatered) can be expressed through `manage_bees action=water`. |
| Executed | No | Runtime not re-probed under the audit brief. |
| Effective | Not verifiable | Source shows the health debit is offset by recovery; no run was made. |
| Observable/recoverable | Yes | Honey kg, health, reserve and dearth are published. |
| Settled/durable | Yes | Colony state and honey inventory persist. |
| Repeatable/economical | Partial | Deterministic seed path exists; no paired evidence was generated. |

## Per-stage trace

- **Tool/schema:** `manage_bees action=water`, `action=feed`, `get_herd_status` / `get_observation` reads.
- **Registration/availability:** see Stage 4.
- **Handler:** apiary tick plus water/feed tools.
- **Engine mutation:** nectar gain uses `water.nectarFactor`; health uses the post-pass debits; apiary `valueCents` tracks population and health.
- **Scheduler/Night caller:** apiary tick system.
- **Persisted state/invariants:** colony health, population, honey, water, syrup and dearth ticks.
- **Observation/alert:** apiary rows and alerts expose both arms' outcomes.
- **Ledger/NAV:** water haul posts utilities/cash; harvested honey posts inventory; apiary value is in NAV.
- **Source symbols:** `consumeColonyWater`; `updateColony`; `honeyGrade`; `computeNav`.
- **Evidence class:** source-verified for the mechanism; runtime claim **not re-probed**.

## What works

The watered and unwatered arms are both expressible, and the state needed to compare them is published. A future authorized probe can pair them on one seed.

## What is broken or missing

The profit claim cannot be settled from source alone. Source arithmetic predicts a weak health separation because the `+1` recovery offsets the stress debits (`ENV73-H1`), and predicts no dearth health separation in the no-seam case (`ENV73-M1`). Those are hypotheses for a runtime probe, not measured results. No honey or health delta is claimed here.
