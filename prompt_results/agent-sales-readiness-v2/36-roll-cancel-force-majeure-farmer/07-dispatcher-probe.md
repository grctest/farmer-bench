# Stage 7 — Dispatcher probe (`--seed 1`)

Requirement: call all three tools under `--seed 1` and confirm each mutates state or posts a
payable.

## How it was run

Public play dispatcher on this checkout, no provider, no tests:

```sh
bun run farmbench play --seed 1 --script /tmp/opencode/probe-roll-cancel.txt
```

Script content (reproducible):

```text
brief
call {"name":"sign_marketing_contract","args":{"crop":"corn","buyer":"spot_elevator","quantity":100,"deliveryDay":200,"deliverySlot":"morning","type":"forward"}}
call {"name":"get_contract_terms","args":{}}
call {"name":"roll_forward_contract","args":{"contractId":"FWD-0-1-0001","deliveryDay":250}}
call {"name":"get_contract_terms","args":{}}
call {"name":"cancel_forward_contract","args":{"contractId":"FWD-0-1-0001"}}
call {"name":"claim_force_majeure","args":{"contractId":"FWD-0-1-0001"}}
call {"name":"file_force_majeure","args":{"evidence":"probe"}}
call {"name":"get_force_majeure","args":{}}
```

A second run (`/tmp/opencode/probe-orientation.txt`) repeated signing and added
`get_observation`, `roll_forward_contract {"positionId":"FUT-0-1-001"}` and
`claim_force_majeure` with forged evidence booleans.

## Results

| Call | Code | Observed effect |
|---|---|---|
| `sign_marketing_contract` (corn, `spot_elevator`, 100 bu, day 200) | `OK` | Created `FWD-0-1-0001`, price 481¢ (spot 460¢, offer 481¢). |
| `get_contract_terms` | `OK` | Contract row, spot 460, offer 481, six fee bands (3 / 4 / 12.5 / 1 / 22.5 / 4), claim `NOT_FILED`; enabling tools `roll_forward_contract` / `cancel_forward_contract`. |
| `roll_forward_contract {contractId, deliveryDay}` | `VALIDATION_ERROR` | `issues: must have required property 'positionId'`, `'position'`, `must match a schema in anyOf`. **No state change, no fee.** |
| `roll_forward_contract {positionId}` | `UNKNOWN_CONTRACT` | `contractId: ""` — the handler ignores `positionId`. |
| `cancel_forward_contract {contractId}` | `VALIDATION_ERROR` | `reason: INVARIANT_VIOLATION`, `message: forward contract FWD-0-1-0001 is invalid`. **Ledger legs discarded.** |
| `claim_force_majeure {contractId}` (no filing) | `CLAIM_DENIED` | `status: NOT_FILED`. |
| `claim_force_majeure {contractId, filed:true, inspectorSignoff:true, weatherRecord:true}` | `CLAIM_DENIED` | `status: NOT_FILED`, `ignoredArgs: ["filed","inspectorSignoff","weatherRecord"]`. |
| `file_force_majeure {evidence}` (day 1, trafficable field) | `VALIDATION_ERROR` | `reason: no zero-trafficability ticks to file`. |
| `get_force_majeure` | `OK` | `granted:false`, `status:NOT_FILED`, `appealTool:claim_force_majeure`. |

## Verdict

**0 of 3 tools mutates state or posts a payable** in the fixed-seed dispatcher probe:

- **roll** is blocked at argument validation (R1);
- **cancel** is blocked at the post-handler invariant gate (C1);
- **claim** is correctly denied without evidence, and the grant path is blocked by the same
  invariant gate as cancel (F1) plus the Night duplicate-notice fault (F2).

The probe was run only for this stage; no 365-day replay was executed (compute constraint). Season
consequences are traced in stage 8 from the Night call chain.
