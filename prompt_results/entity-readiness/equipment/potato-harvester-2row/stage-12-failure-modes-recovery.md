# Stage 12 — Failure modes and recovery

**Stage verdict:** Partially functional (`PH2-001`, `PH2-003`, `PH2-004`, `PH2-005`, `PH2-006`, `PH2-008`, `PH2-011`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Guard | Rejection / recovery source | Evidence class | Result |
|---|---|---|---|
| 35-day lead not cleared | `tools/registry-work-order-activation.ts:129-141` → `MACHINE_NOT_DELIVERED` with `availableDay`; `machine-capability.ts:93-104` | `source-verified` | Pass — specific, non-destructive |
| Wrong crop scope | `registry-work-order-harvest.ts:112-140` only when header supplied; `machine-capability.ts:202-217` fleet-wide fallback | `source-verified` | **Fail — `PH2-001`** |
| Full storage / partial field | `tools/registry/storage.ts:1128-1160` (store tool only); `registry-work-order-harvest.ts:102-109` rejects partial acres | `source-verified` | **Fail — `PH2-006`, `PH2-011`** |
| Mud / frost / stones / trafficability | `FIELD_NOT_TRAFFICABLE` (`:72-74`), `FROST_RISK` (`:255-268`), stone cash bill + no-op downtime (`crop-completion.ts:1305-1347`) | `source-verified` | Partial — `PH2-005` |
| Unqualified operator / grounded machine | `registry-work-order-activation.ts:150-215`, `machine-capability.ts:74-92`, `NO_OPERATOR` / `OPERATOR_EXHAUSTED` / `MACHINE_OUT_OF_SERVICE` | `source-verified` | Pass |
| Dry tank / low reserve | `machinery-system.ts:253-288` pauses with `machine refuel — tank dry`; `FUEL_RESERVE_LOW` notice names `refuel` | `source-verified` | Pass for machines in the fuel regime (`PH2-012`) |
| Overdue service | `machinery-system.ts:716-721` `shop:due_service` alert, neglect uplift at `:204-217` | `source-verified` | Pass |
| Cold start / laid-up | dead alert (`observe-alerts.ts:922`); no hitch block; no un-lay tool | `source-verified` | **Fail — `PH2-003`, `PH2-004`** |
| Rejected quote / sale | repair `:52-71,197-199`; auction `:131-147,199-220`, lien guard | `source-verified` | Pass |
| No cash mint / duplicate asset / half-applied lift / stranded order | balanced ledger postings, `cashAlreadyPosted`, duplicate-id guard, activation `OK`/`QUEUED` view; `invariants.ts:462-465,795-805,842` | `source-verified` | Pass at source level; runtime not probed |

## Full end-to-end trace

- **Public tool / exact schema:** all mutation tools above; rejection codes are registered in `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` and mapped by `registry-types.ts#toolStatusForCode`; enabling tools validated against `providerVisibleTools()` via `installRegisteredToolNames`.
- **Registration / availability predicate:** unchanged from stages 1–11; duplicate-name assertion at `registry.ts:432-441`.
- **Handler:** every rejection path returns either the original `state` or a *queued* order with `workOrderId`/`workOrderStatus`/`enablingTool` (`registry-work-orders.ts:1514-1532`).
- **Engine mutation:** none on rejection; queued orders are rescaned by `runScheduler` (`scheduler/index.ts:712-...`) and by `autoResumeDecision` (carry-over).
- **Scheduler / Night caller:** machinery night pass and scheduler re-check gates each tick; `assertStateInvariants` runs after every tick (`tick.ts:102-104`).
- **Persisted state + invariants:** unique ids, balanced ledger, non-negative safe-integer money, bound machine/operator invariants.
- **Observation / alert:** `buildObservation` publishes deadlines, alerts, notices, `pendingInputs` and enabling tools; several advertised guards lack alerts (`PH2-003/004/006`).
- **Ledger / NAV settlement:** no posting on rejection; one posting per accepted mutation.
- **Callers / rollback / duplicates / units:** dispatcher idempotency key at `runner/dispatcher.ts:774-792` prevents replay with the same `callId`; `validateToolArgs` at `:1169-1179`; `normalizeToolArgKeys` at `:1385-1389`. No runtime probe.

## Finding references

- All High findings `PH2-001`–`PH2-005` and Medium `PH2-006`, `PH2-008`, `PH2-011` are failure/recovery relevant.
