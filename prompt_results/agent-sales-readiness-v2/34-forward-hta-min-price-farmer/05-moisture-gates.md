# Moisture gates

## Scope

Does a moisture-failing delivery get rejected or repriced at the gate?

## Live caller chain

- Signing records the optional spec: `signForwardContract` accepts `maxMoisturePct` (`marketing-contracts.ts:514-523`, stored at line 733) and the tool exposes `maxMoisturePct` (`input-schema-fallbacks.json` → `sign_marketing_contract` arg list).
- Settlement enforces it in `settleDueForwardContracts` (`marketing-contracts.ts:1340-1367`):
  1. `elevatorEligible && moisturePct > severeGate` → `continue` (lot skipped, **not** counted as rejected, still counts as shortfall).
  2. `typeof moisturePct === 'number' && moisturePct > contract.maxMoisturePct` → `moistureRejectedQuantity += lot.quantity; continue`.
  3. At the end, `excusedQuantity = min(contract.quantity, moistureRejectedQuantity)`, `shortfallQuantity = max(0, quantity − excused − grossDelivered)`.
- A wet lot *without* a contract moisture spec is repriced instead: `elevatorScaleShrink` reduces paid quantity and `elevatorDryingFeeCents` charges drying (`marketing-contracts.ts:1370-1420`).
- Corn profile: `elevator_drying_gate_pct = 15`, `elevator_severe_moisture_pct = 22` (`src/farmbench/catalog/data/grain-handling.json`).

## Probe evidence (`--seed 1`)

- `FWD-0-120-0005`: forward 400 bu, `maxMoisturePct: 16`, due day 158 morning.
- On day 158 a fresh corn lot at **20% moisture** was in inventory.
- Result: `moistureRejectedQuantity: 400`, `deliveredQuantity: 0`, `shortfallQuantity: 0`, `settlementCents: 0`, `status: settled`.
- The moisture-failing bushels were rejected and **excused** from the shortfall buyback; the lot stayed in inventory.
- Repricing path observed separately: the deferred-pay contract (`FWD-0-120-0007`) later took that 20% lot with no moisture spec; `grossDeliveredQuantity = 400`, `scaleShrinkQuantity ≈ 26.7`, `deliveredQuantity = 373.27` — i.e. a wet lot without a spec is shrunk and charged drying rather than rejected.

## Findings

### F-06 (Medium) — a lot wetter than the severe gate is booked as a shortfall, not a moisture rejection

The severe-gate `continue` (lines 1348-1353) runs **before** the `contract.maxMoisturePct` check. A contract with `maxMoisturePct` set that receives a lot wetter than `elevator_severe_moisture_pct` (22% for corn) will not add to `moistureRejectedQuantity`; instead those bushels become `shortfallQuantity` and a full spot+15 buyback penalty. The code comment calls this "existing shortfall behaviour", but it contradicts the contract gate's own purpose: the buyer refused those bushels at the agreed spec, so they should be excused, or at least reported under a distinct refusal code.

**Fix:** in `settleDueForwardContracts`, when `contract.maxMoisturePct` is defined and `moisturePct > contract.maxMoisturePct`, record the rejection before the severe-gate skip (or emit a `MOISTURE_SEVERE_REJECTED` marker on the receipt) so the agent can see why the shortfall was assessed.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **pass** at the 16% spec gate (rejected, excused, zero penalty); a severe-gate edge case is misclassified (F-06).
