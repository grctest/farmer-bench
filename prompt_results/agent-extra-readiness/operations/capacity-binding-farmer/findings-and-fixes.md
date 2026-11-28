# Findings and fixes — Capacity binding

Lens: every field order binds real slots or queues without spending seed early. Re-verified against current `src/` this run; stale content replaced.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| CB-03 | Low | Capacity pressure in `activateOperationWorkOrder` still returns `OK`+`queuedReason` | OPEN (partially fixed) — source-verified |
| CB-02 | Low | `schedulableCrewSlots` is a published helper with no live caller | OPEN — source-verified |
| CB-01 | Medium | Phantom machine slot via `Math.max(base.machines, serviceable.length)` | FIXED — source-verified + runtime-probed |
| CB-04 | Low | Stale premise: QUEUED orders spend seed early | RESOLVED — source-verified |

**Open findings: 2 (both Low). One Medium defect fixed; one stale premise resolved.**

## Detail

### CB-03 — Capacity pressure envelope still `OK` on one path (Low; source-verified, partially fixed)

- `src/farmbench/tools/registry-work-order-activation.ts:1026-1040` queues on capacity pressure but returns `code:'OK'` with `data.queuedReason:'phase_capacity'`.
- `src/farmbench/tools/registry-work-orders.ts:2171-2178` (the other path) was fixed to return `code:'QUEUED'` — only the residue remains.
- **Fix** — return `QUEUED` consistently from `activateOperationWorkOrder`, keeping `queuedReason`/`enablingTool` detail.

### CB-02 — `schedulableCrewSlots` has no live caller (Low; source-verified)

- `src/farmbench/engine/scheduler/capacity.ts:483` exports it; repository search finds only tests (`tests/unit/engine/p2-capacity-night-controls.test.ts`, `task-assignments.test.ts`) and public re-exports; live callers use `crewSlotsAfterReserves:468-476`.
- **Fix** — remove the helper or route legacy callers through it; update `lat.md/scheduler.md#Capacity` to name `crewSlotsAfterReserves` as the live authority.

### CB-01 — Fixed (Medium; source-verified + runtime-probed)

- Prior claim: `machines: Math.max(base.machines, serviceable.length)` gave a phantom slot. Current `capacity.ts:231-236` uses `state.machinery.machines.length > 0 ? serviceable.length : base.machines`, matching `lat.md/scheduler.md#Capacity`.
- **runtime-probed** — grounded fleet → `machines:0`; empty fleet → `machines:1` (documented fallback).
- **Resolution** — no fix needed; keep the grounded-fleet regression probe.

### CB-04 — Stale premise resolved (Low; source-verified)

- `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder:93-97` gates seed/cash charges on `code==='OK'` and `active`/`reserved`; queued orders are seed-neutral.

## Now-fixed items (previous claims that no longer hold)

- " Machine slots use `Math.max(base.machines, serviceable.length)` " — **fixed** on current source.
- " Capacity pressure returns `OK` with `queuedReason` on every path " — **partially fixed**: `maybeActivateCropWorkOrder` now returns `QUEUED`; only `activateOperationWorkOrder` remains.
- " QUEUED orders spend seed early " — **resolved**: stale premise.

## Verification method

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5 deterministic `capacityResourcesForState` calls; no live model provider invoked.
