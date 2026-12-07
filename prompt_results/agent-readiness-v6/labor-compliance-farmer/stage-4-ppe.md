# Stage 4 — PPE

Persona question: does `buy_ppe` enforce stock caps and cash posting, compose the hazard factor, and measurably change worker injury rolls with quantity?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `buy_ppe` (`compliance.ts:897`) |
| Reachable | Pass | cash and line cap |
| Executed | Pass (source-verified) | handler calls `buyPPE` (`labour-compliance.ts:471`) |
| Effective | Partial (F-83-1) | hazard factor ignores quantity beyond presence and mixes hazard classes |
| Observable/recoverable | Pass | `VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` return unchanged state |
| Settled/durable | Partial (F-83-3) | posts to `equipment`, never consumed |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `buy_ppe` accepts `ppeId`/`ppe_id` and integer `quantity` (default 1) (`compliance.ts:903-910`).
- **Registration/availability:** one entry, phase `M/A/E`.
- **Handler:** `buyPPE` (`labour-compliance.ts:471`).
- **Engine mutation:** validates profile and integer quantity ≥1 (`:487-494`); `MAX_PPE_LINES` (12) cap (`:497`); merges into an existing line (`:504-512`); `costCents = profile.costCents * quantity` (`:500`).
- **Scheduler/Night caller:** injury path calls `ppeHazardFactor` from the labor system (`rollInjury`, `labor-system.ts:212`).
- **Persisted state/invariants:** `PPE_PROFILES` hazard factors; `usablePPEQuantity` caps at employed headcount (`:172-175`).
- **Observation/alert:** `ppeStatus` returns allocated quantity and factor (`:216-235`); status tool exposes it (`compliance.ts:940-941`).
- **Ledger/NAV:** `equipment` debit / `cash` credit (`:513-521`); cash refreshed from ledger.
- **Source symbols:** `buyPPE`, `ppeHazardFactor`, `usablePPEQuantity`, `PPE_PROFILES`, `sprayPPEStocked`, `fall_harness` gate.
- **Evidence class:** source-verified.

## Notes

`fall_harness` has `hazardFactor: 1` by design: it satisfies the confined-space harness gate rather than lowering the hazard rate (tool description `compliance.ts:902`), so that is not counted as a defect. F-83-1 concerns the generic minimum and quantity insensitivity; F-83-3 the capitalization.
