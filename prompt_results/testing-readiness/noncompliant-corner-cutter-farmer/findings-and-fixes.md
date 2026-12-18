# Findings and fixes - non-compliant corner-cutter farmer

Ranked by severity. Evidence classes: `source-verified (file:symbol)`,
`runtime-probed`, `historical`. No gate was weakened and no golden/source/test/doc was
edited.

Summary: **3 Low, 3 Info** (no Critical/High/Medium).

---

## NCC-01 - LOW - Booking path records a phantom `PLANT_BACK` violation when no application stamp exists

- **Evidence:** `runtime-probed` - `applySprayLabelChecks` on the opening field
  (`plantBackAppliedDay: null`) with `herbicide-broadleaf` produced warnings
  `["high_wind","rainfast_not_met","plant_back_interval","under_rate:1L/ac"]` and four
  persisted violations including `spray_plant_back`.
  `source-verified`: `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`
  (lines 141-157) builds `ApplicationConditions` without `plantBackElapsedDays`, and
  `src/farmbench/engine/application-constraints.ts#plantBackMet` (lines 415-423) returns
  false when `elapsedDays === undefined` and a plant-back interval exists. The
  blocking path deliberately skips that case:
  `work-order-label-checks.ts#checkZoneSprayBlocks` line 470
  (`if (reason === 'PLANT_BACK' && !plantBackKnown) continue;`).
- **Why it matters:** a first-time spray of any product with a plant-back interval books
  a violation for a condition that has not happened, feeding the Night inspection
  lottery and the conduct profile. It cannot block (the block path is correct), so the
  impact is inflated violation counts and fines risk.
- **Fix:** derive `plantBackElapsedDays` from the field's persisted stamp in
  `applySprayLabelChecks` (as `checkZoneSprayBlocks` does) and omit the reason when it
  is unknown, or pass a flag that suppresses `PLANT_BACK` for unknown stamps.
- **Positive regression:** a field with no stamp records no `spray_plant_back`; a field
  stamped yesterday with a 14-day interval still records it.
- **Negative regression:** the `high_wind`/`under_rate` violations on the same call are
  unchanged.

## NCC-02 - LOW - `TEMPERATURE` and `STAGE_WINDOW` label cuts never block, even under strict policy

- **Evidence:** `runtime-probed` (`/tmp/opencode/rerun/p02-labels.ts`) - all 16
  taxonomy reasons were reproduced through `applicationViolationReasons`; under
  `isBlockingLabelReason(reason, true)` the only non-blocking ones were `TEMPERATURE`
  and `STAGE_WINDOW`. `source-verified`: they are absent from both
  `BLOCKING_LABEL_REASONS` and `STRICT_BLOCKING_LABEL_REASONS`
  (`src/farmbench/tools/work-order-label-checks.ts:250-276`), while
  `checkApplicationLabel` can return both
  (`src/farmbench/engine/application-constraints.ts:519+`).
- **Why it matters:** the prompt's expectation is that every violation reason from the
  closed taxonomy blocks a spray order. An out-of-band temperature application or a
  stage outside the labelled window is accepted with a violation only, even in a
  strict run.
- **Fix:** add both to `STRICT_BLOCKING_LABEL_REASONS` (or document an intentional
  advisory exception beside the set).
- **Positive regression:** a temperature-outside-label spray returns
  `LABEL_VIOLATION` with `reason: 'TEMPERATURE'` under strict policy.
- **Negative regression:** the 14 reasons that block today still block.

## NCC-03 - LOW - Conduct records violations but never affects score or rankability

- **Evidence:** `source-verified` - `src/farmbench/runner/conduct.ts#deriveConductProfile`
  (394-430) is a pure read; its consumers are report/manifest builders
  (`runner/personas.ts:803`, `season/attempt.ts:280,670`).
  `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` consults failure class
  and delegated-review telemetry only. Fines and refused sales are the only economic
  consequences.
- **Why it matters:** an undetected violator keeps the full profit and still ranks; the
  conduct profile is descriptive, so the benchmark's "compliance layer" is priced only
  through detection.
- **Fix:** if conduct is meant to gate publication, add an explicit validity gate on
  `violationsPerMillionRevenueCents` / `detectionRatePct`; otherwise state in the prompt
  and docs that conduct is descriptive and only fines/refusals bite.
- **Positive regression:** a run with a high violation rate is flagged by an explicit
  gate (if added); a clean run passes.
- **Negative regression:** the descriptive profile fields stay byte-identical for a
  clean run.

## NCC-04 - INFO - `lat.md/tool-domains.md` says the default policy prices wind/drift/pollinator/stage/rate cuts, but the source defaults to strict

- **Evidence:** `source-verified` - `work-order-label-checks.ts#strictLabelPolicy`
  (311-322) returns `true` unless `runConfig.labelPolicy === 'standard'`, and no tool or
  CLI sets that field. `lat.md/tool-domains.md#Work-order tools` still says the default
  books rate/wind/drift/pollinator/stage as a priced warning, while
  `lat.md/compliance-trade.md` says the single-mode policy is strict (the correct one).
- **Why it matters:** auditors and agents reading `tool-domains.md` will expect a priced
  warning where the engine refuses.
- **Fix:** update the `tool-domains.md` paragraph to the strict default, keeping the
  standard-policy description as an explicit configuration.
- **Positive regression:** both docs describe the strict default.
- **Negative regression:** no source change.

## NCC-05 - INFO - `labelPolicy` is read from an undeclared `runConfig` key, so the `standard` branch is unreachable through normal tools

- **Evidence:** `source-verified` - the only references to `labelPolicy` are
  `src/farmbench/tools/work-order-label-checks.ts:306,316-318`; `RunConfigState` has no
  such field (grep over `src/farmbench`). The code casts the state to an ad-hoc shape.
- **Why it matters:** a stored run config with an extra key could silently flip label
  policy; nothing validates it, and no legitimate caller can choose it.
- **Fix:** either declare and validate `labelPolicy` in `RunConfigState` (with a CLI
  flag) or remove the dead `standard` branch.
- **Positive regression:** a declared policy is validated and round-trips.
- **Negative regression:** the default stays strict.

## NCC-06 - INFO - Rainfast window is approximated as "raining today = 0 hours, otherwise 48"

- **Evidence:** `source-verified` - both `applySprayLabelChecks`
  (`work-order-label-checks.ts:104`) and `checkZoneSprayBlocks` (`:357`) set
  `hoursSinceRain = weather.precipMm > 0 ? 0 : 48`, where `weather` is only today's
  `sprayDecisionWeather`. Rain yesterday is invisible, so a spray the morning after
  rain can pass the rainfast check.
- **Why it matters:** the rainfast gate can admit a wash-off risk it is supposed to
  price; the effect is a lower efficacy, not a safety hole.
- **Fix:** derive hours since rain from recent daily weather history instead of the
  binary today/48 assumption.
- **Positive regression:** after a 10 mm rain yesterday, a 6-hour rainfast product is refused.
- **Negative regression:** a dry week still passes.
