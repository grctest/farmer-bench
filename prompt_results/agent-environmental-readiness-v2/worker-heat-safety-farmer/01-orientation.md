# Stage 1 — Orientation

**Question:** does `get_safety_status` expose certifications, coverage, incidents and the enabling tools?

**Source-verified.** The tool is registered at order 56 in `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`name: 'get_safety_status'`, domain `observe`, phase `*`), so it is available in every phase. It is assembled into `TOOL_REGISTRY` by `src/farmbench/tools/registry.ts` and routed by `src/farmbench/runner/dispatcher.ts#findTool` (dispatcher line 971). Its handler (`observe.ts:1359-1415`) publishes:

- `hazards` — `state.safety?.incidents ?? 0`, the real incident counter written by `safety.ts#recordSafetyIncident`;
- `ppeStock` and a single `enablingTool: 'buy_ppe'` — purchasing is exposed through `src/farmbench/tools/registry/compliance.ts` (`buyPPE`, line ~850), and `labour-compliance.ts#ppeHazardFactor` is a live consumer in both `labor-system.ts#rollOwnerInjury` (line 360) and `machinery-system.ts` (line 368);
- `requiredCertifications: [...SAFETY_CERTIFICATIONS]` and per-worker `certifications` — the four published codes from `safety.ts#SAFETY_CERTIFICATIONS`;
- `recentNotices` filtered to `SAFETY_INCIDENT` / `ROAD_RESTRICTED` / `LABEL_VIOLATION` / `REGULATORY_BLOCK`;
- `strainExposure` per worker via `safety-system.ts#workerStrainExposure` (live).

**Broken:** the `heatFactor` and the `temperatureC` fed into `workerStrainExposure` come from `(state as …).weather?.tMaxC ?? 0` (`observe.ts:1365-1372`). `FarmState` has no `weather` field (`src/farmbench/engine/state/types.ts` has no such key; `src/farmbench/engine/weather.ts:416` uses a local `weather:` object, not persisted farm state). The expression therefore always resolves to `0 °C`, so `heatInjuryFactor(0) === 1` and the status view can never show a hot-day hazard. The live Night roll instead reads `dailyWeather(seed, clock.day).tMaxC` in `labor-system.ts:935-939`.

**Gap:** the status publishes no enabling tool for obtaining a certification — only `buy_ppe`. The `equipment_operation` requirement in `safety.ts#requiredSafetyCertification` has no live gate caller (see stage 4).

**Verdict:** partially functional. Certifications, coverage, incidents and `buy_ppe` are exposed and real; the heat readout is dead, and the certification path has no advertised enabling tool. **Fix:** pass `context.seed` and `state.clock.day` into the handler and call `dailyWeather(seed, day).tMaxC`, and add the training tool as a second `enablingTool` for uncovered certifications.
