# Stage 1 — Orientation

`get_safety_status` exposes certifications, coverage, incidents, the live heat/strain view and the enabling tool, so an agent can orient before acting. **Works.** [source-verified]

- Tool registered as `get_safety_status` (domain `observe`) with data: `hazards` (incident count), `ppeStock`, `heatFactor`, per-worker `strainExposure`, `enablingTool: 'buy_ppe'`, `requiredCertifications` from `SAFETY_CERTIFICATIONS`, per-worker certification coverage, and the last five safety/regulatory notices — `src/farmbench/tools/registry/observe.ts:1360-1404`. Joined into `observeToolEntries` and `TOOL_REGISTRY` via `src/farmbench/tools/registry.ts:125`.
- Certification list is the closed four-item set `sprayer_applicator | cdl | equipment_training | wps_handler` — `src/farmbench/engine/safety.ts:61-66`.
- Heat factor in the status read is computed from `dailyWeather(context?.seed ?? 'farmbench', state.clock.day).tMaxC` then `heatInjuryFactor` — `observe.ts:1372-1382`. PPE factor in the status read is a **local estimate** `ppeStock > 0 ? 0.75 : 1` (`observe.ts:1370-1371`), whereas the injury roll uses `ppeStatus(state).factor` (`src/farmbench/engine/labor-system.ts:195`); see finding F2.
- Design intent: `lat.md/environmental-systems.md#Worker safety` states `get_safety_status` exposes required certs, worker coverage, incident count and recent notices. [committed-artifact]

Verdict: exposed, reachable, functional; the only gap is PPE-factor parity (F2).
