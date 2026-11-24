# Stage 2 — Invest in information (v4)

**Works.** Sensor/subscription purchases measurably tighten `get_advice` fidelity: `adviceQualityMultiplier` is now multiplied into the read (`src/farmbench/tools/registry/info-advice.ts:8,182`), which calls `adviceBiasScore` (`src/farmbench/engine/info-network.ts:350-352`). This closes the v3 "dead helper" residual of PA-17. `adviceObservation` (`src/farmbench/engine/info-network.ts:297-323`, called at `info-advice.ts:204`) publishes a sanitized envelope: no `truth` and only a coarse `errorBand` from published parameters, not the realized error.

**Works.** `manage_consultation request/status` and `manage_mail receive/open/flag/route` remain reachable. Mail routing is now genuinely wired: `src/farmbench/tools/registry/letters.ts:26` builds a dispatcher and `:141` calls `routeLetter` with it (`src/farmbench/engine/letters.ts:302,332`), closing PA-18.

**No residual.** The earlier raw-`error` leak is closed by `errorBand`. Fallback schemas expose real argument keys (PA-11 FIXED, `src/farmbench/tools/input-schema-fallbacks.ts:24,148`).
