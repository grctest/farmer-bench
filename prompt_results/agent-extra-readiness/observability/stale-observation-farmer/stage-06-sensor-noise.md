# Stage 6 — Sensor noise

**Claim under test:** confirm `sensorNoiseMultiplier` reaches an installed sensor and affects the reading's confidence.

**Source-verified.** `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (lines 161–174) multiplies active sensors of selected kinds, filters by field id, and clamps to `[0.15, 1]`. It has **live callers**: `#scoutingSensorMultiplier` (line 189), `#weatherSensorMultiplier` (line 204), `#marketSensorMultiplier` (line 212), consumed by `src/farmbench/tools/registry/field-work.ts` line 468, `tools/registry/observe.ts` line 503, `tools/registry/info-advice.ts` lines 432/434 and `tools/registry/info-economy.ts` lines 585/821. So the helper itself is **not** dead.

**The gap:** `src/farmbench/engine/imagery.ts#orderImagery` computes `noiseScale = profile.baseNoise * (1 + profile.cloudRisk)` (line 169) and `confidence = max(0.1, 1 - noiseScale*2)` (lines 186–187) purely from the product profile and RNG noise; it never imports or calls `sensorNoiseMultiplier`/`weatherSensorMultiplier`. An installed `imagery`/weather sensor therefore does **not** tighten an imagery reading's published confidence, contrary to the lens's expectation (and to the spirit of `lat.md/information-programs.md#Sensors and subscriptions`, which says sensors reduce noise on scouting/weather/market signals).

**Runtime-probed.** No installed sensors were present in the canonical opening (`seed:'1'`), so the effect (or absence of it) was not measured at runtime; this finding is **source-verified only**.

**Verdict:** FAIL — noise model is live for other reads but disconnected from imagery confidence. Finding F1 (Medium).
