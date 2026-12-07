# Stage 8 — Harvest timing: right, "too early", "too late" (termination)

**Stage question:** Is spring termination the "harvest", is the termination window published, does termination bond a machine/labour and change soil/residue state, and is grazing a real alternative?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Termination is the harvest | `cover_mix.json` `harvest.kind:'season'`, `season:'spring'`; bulletin `observability.ts:1836-1840` (`harvestMeans:'termination_or_grazing'`) | source-verified | confirmed |
| Window published | `observability.ts:1108-1114` (startDay 60, endDay 151) | source-verified | confirmed |
| `terminate_crop` creates work order | `src/farmbench/tools/registry/field-work.ts:558` (`terminate_crop` → `createTerminateWorkOrder`) | source-verified | confirmed |
| `terminate_intercrop` engine | `intercropping.ts:432` | source-verified | confirmed |
| Minimum termination age | `intercropping.ts:93` (`INTERCROP_MIN_TERMINATION_AGE_DAYS = 30`), `:445` | source-verified | confirmed |
| Termination changes soil/residue | `intercropping.ts:456-470`; `crop-operations.ts:1440-1455` | source-verified | confirmed |
| Grazing alternative | `intercropping.ts:255` | source-verified | confirmed (herd-gated) |
| Service credit only on cropStand path | `crop-operations.ts:1461-1507` | source-verified | **seam split** |
| No month enforcement | `registry-work-order-harvest.ts:326-345` (only date_range gated) | source-verified | partial |

## Full trace

`terminate_crop` → `createTerminateWorkOrder` (`terminate_cover`) → scheduler binds machine/operator → completion `applyCoverTermination` (`crop-operations.ts:1327`) → soil N + residue + service credit → `terminateIntercrop` if an intercrop exists (`crop-operations.ts:1573`) → field status.

## Source-verified specifics

- Both termination routes change persisted soil/residue state; neither is a mere notice.
- The window (day 60–151) is published so the agent can time termination.
- Late termination cost is indirect (the cover can set seed/regrow), not a modelled penalty.

## Gaps

- The dedicated `terminate_intercrop` tool posts no service credit; only the work-order path does (CM-SEAM-H1).
- The termination window is not a hard gate.
- No runtime probe.
