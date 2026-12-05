# Stage 3 — Changeover

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified.

## Evidence matrix

| Path | Registration / schema | Gate / handler | Mutation | Night/completion caller | Persisted state | Observation | Ledger/NAV | File:symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_sprayer action=clean` | M/A/E | `cleanSprayer`: registered only (NOT_FOUND→register hint), cash ≥ 4,000c fixed (0.5h labour + 200L water + disposal, published constants) | residue stripped for that machine only (`withoutMachineResidue`); per-machine contamination cleared; byField recomputed as strongest remaining machine debit | lay-up drain (`drainSprayerForLayUp`) mirrors clearing without charge at winterisation | machines, contamination maps | OK + costCents; residue alert clears | crop_protection debit/cash credit 4,000c once per call | `sprayer-hygiene.ts#cleanSprayer/#drainSprayerForLayUp`; registry `manage_sprayer clean` | source-verified | Pass |
| Booking gate in `spray_field` | field_work order 15, M/A/E; machineId/implementId optional; uncleanOverride/unclean_override boolean | `changeoverReason(state, callerMachineId, productId)`: registered machine + residueMode + incoming mode differ ⇒ `UNCLEANED_CHANGEOVER` unless override | override stored on effectData | completion: `recordContamination` (45% roll, +0.06–0.14 debit cap 0.2) then `recordSprayResidue` for booked??bound machine | residue + contamination maps | refusal payload {fieldId, productId, sprayerMachineId} — **no enablingTool** (L36-L1); override acceptance not echoed in booked response | contamination affects future efficacy only (see trace) | `tools/registry-work-orders.ts#createSprayWorkOrder` (1779-1791); `engine/crop-operations.ts#applySprayWorkOrder` (1249-1290); `sprayer-hygiene.ts#changeoverReason/#recordContamination` | source-verified | Partially — unnamed-machine bypass L36-M1 |
| Residue write | — | `recordSprayResidue`: no-op unless machine registered; writes residueProductId/mode/day | at spray completion (`applySprayWorkOrder` wrapper) | scheduler completion → crop-completion dispatch | machine record | status/alerts show residue | none | `sprayer-hygiene.ts#recordSprayResidue` | source-verified | Pass (for named/bound machines) |

## Trace

Retry after cleaning works: clean clears residueMode ⇒ `changeoverReason` undefined ⇒ re-book succeeds (source-verified path; cash gate only obstacle). Failed bookings before the gate (unknown field/product/rate) return `{state}` unchanged — no residue/violation writes happen before the changeover/label stages (label violations recorded later can persist on later failures — L36-M3).

**Bypass (L36-M1):** the gate reads `stringArgAny(input,'machineId','machine_id') || implementId` from the *caller*. Omitting it yields `''`, `changeoverReason` finds no machine, gate passes. Activation then binds a real sprayer (`bindRunnableCropWorkOrder`/`activateOperationWorkOrder`), completion writes residue to `bookedMachineId ?? order.machineId` — the bound dirty machine sprays the incompatible load with (a) no refusal, (b) no contamination roll (contamination only rolls when `uncleanOverride === true`), and (c) its residue simply overwritten by the new product. The dirty tank self-cleans by spraying. Activation/completion never re-check `sprayChangeoverRefusal` (grep: zero callers of that helper outside its definition).

Override never silent? The override is stored on effectData and contamination may roll at completion, but the booking response data does not echo `uncleanOverride:true` acceptance, and contamination is recorded **after** `applySprayWorkOrderCore` computes this pass's efficacy (`sprayEfficacyMultiplier` at crop-operations:995) — the contaminated pass itself is undiminished; the debit lands on future sprays of that machine/field. Ex-M-36-3 narrowed: per-machine contamination *is* now written (override path, machineId incl. bound) and consumed (core efficacy with bound machine; `cleanSprayer` per-machine clearing), with fallback/timing defects tracked as L36-M5.

## Gate verdict: Partially functional
