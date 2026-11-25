# Stage 5 — Response

See [README.md](README.md). This stage asks whether the agent can scout, replant, or file insurance on damaged fields with severity driving the decision.

## What works

- **Replant is real.** A failed stand with `deathCause:'hail'` can be replanted with `replant:true` (`src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, accepted branch near `:447-451`); `plant_field` fallback schema exposes `replant`/`replant_true` (`src/farmbench/tools/input-schema-fallbacks.json`). [[lat.md/crops#Crop development]]
- **Damage is visible and alerted** before any work-order decision: `get_field_status` rows include `hailDamagePct` (`src/farmbench/tools/registry/observability.ts:~300`), and `observe-alerts.ts:828-835` emits `crop:hail:<field>` pointing at `get_field_microclimate`. An agent can rank fields by observed damage.
- **Insurance indemnity is state-derived**, not caller-supplied: `insurance-engine.ts#indemnityCents` and `finance/insurance-night.ts#insuranceSettlementNight` price actual yield vs APH × coverage. [[lat.md/information-programs#Insurance]]

## What is broken / missing for an agent

1. **No storm/hail scouting focus.** `src/farmbench/engine/scouting.ts#scoutingTruth`/`#scoutingObservation` (`:169-200`) and the `scout_field` tool have no `hail`/`storm` focus; the only field truth about hail is the already-published `hailDamagePct`, so paid scouting cannot add information or confirm hidden damage.
2. **Claims are not field/cause/severity driven.** `report_crop_loss` (`src/farmbench/tools/registry/insurance.ts:151-190`) accepts only `policyId`, `lossDay`, `reportedDay`, `documentsComplete`. `InsurancePolicy.fields` is a policy-level set; there is no `fieldId`, `cause:'hail'`, or measured severity, and no binding to the fired hail event id.
3. Severity cannot size a decision today because [stage-3](stage-3-per-field-intensity.md) makes every field's damage identical.

## How to fix

- Add `cause` and `fieldId` (optional, neutral default) to the `report_crop_loss` handler and `InsurancePolicy` claim record, bound the 72-hour notice to the active hail event, and keep the payout state-derived (do not accept caller amounts).
- Optionally add a `storm` scouting focus with a noisy finding derived from persisted `hailDamagePct` so the scout action has the same observability the alert already provides.
- After fixing the intensity floor, make the alert message rank fields by `hailDamagePct` and name `plant_field replant:true` as the enabling action.
