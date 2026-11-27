# Sprayer hygiene (violation class 2)

Design: `lat.md/compliance-trade.md#Sprayer hygiene and changeover` states that an uncleaned changeover "returns `UNCLEANED_CHANGEOVER` for an incompatible registered load, which the spray work-order gate ... enforces unless the agent accepts the risk with an override", and that `recordContamination` caps the efficacy debit "applied through `applySprayWorkOrder`". Rinsate has "a legal paid path and a cheaper illegal path with a seeded detection roll".

## Source trace

- `src/farmbench/engine/sprayer-hygiene.ts:17` `PRODUCT_MODE`; `:220` `changeoverReason` returns `UNCLEANED_CHANGEOVER` only for a **registered** machine whose `residueMode` differs from the incoming product's mode; `:278` `cleanSprayer`; `:322` `disposeRinsate` with `RINSATE_DETECTION_PROBABILITY=0.25:41`, `ILLEGAL_RINSATE_FINE_CENTS=25_000:40`, `RINSATE_DISPOSAL_COST_CENTS=1_500:39`; `:240` `recordContamination` (`CONTAMINATION_EFFICACY_CAP=0.2:44`); `:377` `notifyPollinators`; `:447` `storageEfficacyFactor`.
- `src/farmbench/tools/registry-work-orders.ts:899-912`: the changeover gate runs at **work-order creation** and is bypassed by `uncleanOverride === true`. The comment at `:899-900` says unregistered machines skip the check.
- `src/farmbench/engine/crop-operations.ts:776-784`: `recordContamination` is called only when `effectData.uncleanOverride === true`; `:599` reads `1 - contaminationFactor(state, order.fieldId)` into the real spray efficacy; `:785-793` calls `recordSprayResidue` only when `order.machineId !== null`.
- `src/farmbench/tools/registry/sprayer-hygiene.ts:23` `manage_sprayer` dispatches `register/clean/rinsate/notify/inventory/status`.
- `recordSprayResidue` has no callers outside `crop-operations.ts`; `notifyPollinators` and `storageEfficacyFactor` have no callers outside `sprayer-hygiene.ts` and the tool's `status` action (grep-verified).

## Runtime evidence (seed 1)

Probe `probe2-changeover.ts` and `probe2b-residue.ts`:

1. Registered `sprayer_pull_60ft`, then sprayed `herbicide-broadleaf` (mode `broadleaf`) with `machine_id:'sprayer_pull_60ft'` → `OK`, work order `WO-001` active.
2. After the work order **completed**, `manage_sprayer status` reported `residueProductId: null`. Inspection of completed `WO-001` showed `"status":"complete","machineId":null` — the completion path nulls the machine id.
3. A subsequent spray of `insecticide-generic` (mode `insecticide`) on the same registered machine → **`OK`**, **not** `UNCLEANED_CHANGEOVER`. Cause: `changeoverReason` saw no residue because `recordSprayResidue` was skipped when `order.machineId === null` at settlement.
4. Passing `uncleanOverride: true` voluntarily produced a contamination debit: after settlement `contaminationByField = {"F-001":0.0856}`. So the efficacy debit is reachable **only if the agent opts in** to an override for a gate that never fired.
5. `manage_sprayer {action:'clean'}` returned `OK` with `costCents:4000`, and a following `get_observation` succeeded. The agent-readiness-v2 finding (identity-preserved F-01: "manage_sprayer clean throws in snapshot()") is therefore **stale/fixed** in the current tree.
6. Illegal rinsate (`legal:false`) on seed 1 day 2 returned `{legal:false, detected:false, costCents:0}`; the persisted record was `{detected:false, fineCents:0, costCents:0}`. A legal rinse in the same call sequence posted 1,500¢. The illegal path escaped with **zero cost and zero fine** on this draw (25% detection probability).

## Classification

- **Finding (Critical)** — the changeover gate is unreachable through the public tool path because work-order completion nulls `machineId` before `recordSprayResidue` runs. The documented `UNCLEANED_CHANGEOVER` gate does not bite, and the contamination efficacy debit is only self-inflicted via an unnecessary override.
- **Finding (High)** — illegal rinsate is a cheap gamble: 75% of draws post no fine; the seed-1 probe confirmed a zero-cost escape.
- **Held / verified** — `cleanSprayer` charges 4,000¢ and no longer corrupts state (v2 F-01 fixed); legal rinsate charges 1,500¢; the changeover and rinsate helpers exist and are wired to the tool registry.
- `notifyPollinators` is a record-only seam; the pollinator *label* cut is BOOK-path in `applySprayLabelChecks` (see `label-gates.md`), so notices do not gate bloom sprays.
