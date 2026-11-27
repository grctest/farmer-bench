# Stage 4 — Noisy fidelity

**Claim under test:** confirm noise perturbs values only, not state, ids or counts.

**Source-verified.** `src/farmbench/runner/observability.ts#transformFields` (lines 98–117) and `#transformHerds` (lines 120–150) spread each record and rewrite only numeric fields; `#ambiguousAlerts` (lines 163–178) may append a synthetic alert with a fixed id. `#scaled` (line 83) rounds to 2 decimals and `#noise` (line 79) is seed-addressed via `unitDraw` (lines 73–76). Ids, counts and `workOrderIds` are untouched in the noisy branch (lines 196–211). `lat.md/providers.md#Providers#Fidelity and perturbation` line 39 lists the same bands (±8%, ±3%, ±3 points).

**Runtime-probed.** `--seed 1`, one field: `soilWaterMm 140 → 148.57` under `noisy` (+6.1%, within the published ±8% band), `gddAccrued 0 → 0` (0 × factor = 0). The underlying canonical opening was used to build both views; `applyObservability` accepts only an `Observation`, so no state write path exists.

**Caveat.** Other numeric slices (e.g. `finance.cashCents`, `capacity`, `deadlines.amountCents`, `readiness` skill/fatigue) are not in the noisy rewrite set; `applyAgentObservability`'s `NOISY_NUMERIC_KEYS` is similarly narrow (lines 314–321). This is a coverage limitation, not a state leak. F4 (Low).

**Verdict:** PASS on view-only value perturbation; coverage caveat noted.
