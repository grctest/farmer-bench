# Stage 07 — Frost, winterisation and burst pipe

**Gate bottom line:** PASS; no remaining core hazard defect

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `get_winterisation_status` and `repair_burst_pipe` (`tools/registry/infrastructure.ts:482,542`); frost/winterise actions via `manage_water_ops`.
- **Reachable** — `winterisationStatus` uses `WINTERISATION_DEADLINE_DAY = 280`; `burstPipeOutcome` uses `BURST_REPAIR_WINDOW_DAYS = 21` and `BURST_PIPE_REPAIR_COST_CENTS = 65,000` (`water-rights.ts:645,659,662`); `frostPlantingGate` uses 0.65 severe / 0.3 otherwise and `frostProtectionOutcome` uses 18,000¢ and 0.35/0.2 lifts.
- **Executed** — `armFrostProtection` (`water-operations.ts:272`) runs from `manage_water_ops`; `applyWinteriseCompletion` (`water-rights.ts:841`) has live callers in `crop-completion.ts:2668` and `registry-work-orders.ts:1993` — the prompt's 'integration-owned' note is stale.
- **Effective** — `pipeBurstIrrigationGate` physically blocks irrigation until repair (`water-rights.ts:795-809`) with a durable notice naming `repair_burst_pipe`; `applyBurstToField` / `clearBurstFromField` stamp and clear the burst.
- **Observable** — Winterisation and burst alerts expose deadline, cost, window and enabling tool.
- **Settled** — Protection, winterisation and repair post once; a denied irrigation posts no cash.
- **Repeatable** — Burst history persists in field stamps; no second-season dispatcher run was authorized.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Dated hazard constants | `water-rights.ts:645,659,662,677,709,902,1007` | source-verified | PASS |
| Burst physically gates irrigation | `water-rights.ts:795-809` | source-verified | PASS (previously fixed) |
| applyWinteriseCompletion has live callers | `crop-completion.ts:2668; registry-work-orders.ts:1993` | source-verified | PASS |
| Per-entity hazard margin | `no authorized dispatcher probe` | committed-artifact | NOT VERIFIABLE — WF-08 |

## Findings raised in this stage

- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
