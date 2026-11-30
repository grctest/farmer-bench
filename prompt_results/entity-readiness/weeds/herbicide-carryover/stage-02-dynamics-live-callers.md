# Stage 2 — Dynamics and live callers

**Verdict: fully functional** (source-verified). `soil.ts#decayHerbicideCarryover:1210-1225` computes `daily = min(0.5, 0.02+OM%×0.006)` and `current×(1−daily)^days`, clamped 0..1, with finite/non-negative guards. `agronomy.ts:968` calls it each Night with field organic matter; spray completion stamps new residue. Dynamics change persisted soil state (Effective PASS) and are deterministic (Repeatable PASS). **Trace:** `runTick` → `agronomy.ts` → `decayHerbicideCarryover` → `field.herbicideCarryover`. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT`, `PLANT_BACK_RESIDUE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
