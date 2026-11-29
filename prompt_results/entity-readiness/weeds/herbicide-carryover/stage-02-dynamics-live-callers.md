# Stage 2 — Dynamics and live callers

**Verdict: fully functional** (source-verified). `soil.ts#decayHerbicideCarryover:1210-1225` computes `daily = min(0.5, 0.02+OM%×0.006)` and `current×(1−daily)^days`, clamped 0..1, with finite/non-negative guards. `agronomy.ts:968` calls it each Night with field organic matter; spray completion stamps new residue. Dynamics change persisted soil state (Effective PASS) and are deterministic (Repeatable PASS). **Trace:** `runTick` → `agronomy.ts` → `decayHerbicideCarryover` → `field.herbicideCarryover`. **Evidence class:** `source-verified`.
