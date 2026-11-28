# Findings and fixes — worker heat-safety (current source)

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed probe. Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

## F1 — MEDIUM: heat hazard reads un-derived `dailyWeather(seed, day)`, not state weather

The Night injury roll computes heat from the pure seed+day generator, bypassing the persisted climate/field weather authority used elsewhere, so a stored heat regime does not tighten the hazard. [source-verified]

- Evidence: `src/farmbench/engine/labor-system.ts:934-938` calls `dailyWeather(seed, clock.day)`; `src/farmbench/engine/weather.ts:319` is pure `(seed, day)`, while regime state is applied through `applyClimateRegime`/`applyClimateRegimeState`/`weatherForRunDay` (`:1104,1522,1586`). `lat.md/weather.md#Daily weather` documents the state-derived path. [committed-artifact]
- Fix: pass the live day weather (`weatherForRunDay` or the state-cached `DailyWeather`) from the Night context into `heatInjuryFactor`, and same seed into `get_safety_status` (`observe.ts:1372`). Keep `dailyWeather(seed, day)` only as the generator of record.
- Verified fixed? No.

## F2 — MEDIUM: `get_safety_status` PPE factor diverges from settlement PPE factor

Status uses a local `ppeStock > 0 ? 0.75 : 1` estimate; settlement uses `ppeStatus(state).factor`. An agent reading status can mis-estimate its actual incident rate. [source-verified]

- Evidence: `src/farmbench/tools/registry/observe.ts:1370-1371` vs `src/farmbench/engine/labor-system.ts:195`. Both feed `heatFactor`/`strainExposure` published to the agent (`observe.ts:1382-1385`) but only the latter prices the roll (`labor-system.ts:218-220`).
- Fix: export `ppeStatus` from the labour engine and call it in `get_safety_status`, removing the duplicated literal 0.75.
- Verified fixed? No.

## F3 — LOW: no heat→owner-capability coupling

The heat/PPE seam mutates only worker injuries and comp-claim cash; owner capability comes from cause-based exposure events. A "hot week" audit cannot observe an owner-capability delta without separately logged owner exposure. [source-verified]

- Evidence: heat callers are limited to `labor-system.ts:938` and `observe.ts:1382` (grep across `src/farmbench`); owner path is `owner-exposure.ts`/`wellbeing-system.ts`/`owner-health.ts` per `lat.md/community-welfare.md#Owner work capacity`. [committed-artifact]
- Fix (if coupling is desired): route owner hours spent in hot fieldwork through `resolveOwnerExposure`/`appendOwnerExposure` with a heat cause; otherwise document the separation in the worker-safety doc so the lens does not assert a false causal chain.
- Verified fixed? No — documented as an intentional boundary, not a defect in wiring.

## F4 — LOW: certified ergonomic mitigation is 0.75, not the published 0.5

`lat.md/environmental-systems.md#Worker safety` describes certified operators halving the hazard rate without qualifying the strain branch; `ergonomicInjuryRate` applies 0.75. [source-verified] [committed-artifact]

- Evidence: `src/farmbench/engine/safety-system.ts:34` vs `src/farmbench/engine/safety.ts:7` and doc line 37. Runtime probe: `(8h,50,cert,PPE0.75) = 0.000135` vs uncertified `0.00024`. [runtime-probed]
- Fix: either use `certifiedRateMultiplier` in `ergonomicInjuryRate` for a true halving, or publish both constants and update the doc text to say "certified halves incident rate and cuts strain by 25%".
- Verified fixed? No.

## F5 — LOW: incident loss bounded by cash can under-book cost

`recordSafetyIncident` clamps the 5,000-cent cost to `max(0, cashCents)`, so a near-broke farm books a partial or zero loss for a real incident. [source-verified]

- Evidence: `src/farmbench/engine/safety.ts:171-174`; solvency guard is intentional but the unbooked remainder is not tracked as a payable.
- Fix: post the full 5,000 cents to a payable/liability account and debit cash only up to available balance, mirroring the notices-style bounded-debit pattern.
- Verified fixed? No.

## Now-fixed items (previous suspected seams resolved against current source)

- **Heat maths is live, not advisory:** `heatInjuryFactor` has a Night caller (`labor-system.ts:938`); probe `(35 °C)=1.24`. [runtime-probed]
- **Certified halving is real:** `certifiedRateMultiplier=0.5` reaches `safetyIncidentRate` via `applyCertifiedDiscount` (`safety.ts:11-16`, `safety-system.ts:14`). [source-verified]
- **PPE clamp and strain threshold are real:** 6h threshold and 0.2–1 clamp in `safety-system.ts:21,33`; live roll in `labor-system.ts:197-210`. [source-verified]
- **Assignment gate is enforced:** `evaluateWorkSafety` live in work-order activation and task assignment; uncertified probe returns `REGULATORY_BLOCK`. [runtime-probed]
- **`recordSafetyIncident` posts a real loss:** ledger + cash debit at `safety.ts:175-201`, live bin-entry caller at `operations.ts:619`. [source-verified]
- **Forged flags rejected:** persisted cert filter (`observe.ts:1391-1393`) and `resolveBinEntrySafety` caller-attestation ignore (`operations.ts:601`). [source-verified]
