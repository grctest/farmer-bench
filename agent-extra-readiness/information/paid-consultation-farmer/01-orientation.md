# Stage 1 — Orientation

## Question

Do `buildObservation` and the info reads surface specialists, fees, confidence scopes, arrival lags and the enabling request tool before the agent acts?

## Intended contract (docs)

`lat.md/information-programs.md#Professional consultations:51-55` says `SPECIALISTS` publishes fees, lags, accuracy and bias for six specialists, that `consultationAlerts` feeds `buildObservation`, and that the tool is `manage_consultation`. `lat.md/tools.md#Observations:19-24` describes `buildObservation` as the compact view an agent reasons from, with alerts and opportunities that name enabling tools. `lat.md/tool-domains.md#Schema fallbacks:31-35` says closed fallback schemas let native tool-callers express handler arguments.

## What works

- `buildObservation` is live and the dispatcher returns it: `invokeTool(session, 'get_observation', {})` → `OK` with 31 top-level keys on a seed-1 run.
- After a consult is booked, the observation does carry a consult alert: `consult:CONSULT-0-1-0` / `Consult requested from vet` (live `consultationAlerts` → `observe.ts:956`).
- The enabling tool is discoverable from the registry and its generated schema exposes every handler argument: `manage_consultation` has `action`, `specialistId`, `topic`, `brief` in `input-schema-fallbacks.json` (`TOOL_ARG_KEYS_BY_NAME['manage_consultation']`), and `exportToolSchemas()` includes `specialistId`, `topic`, `brief`.

## What is broken or missing for an AI agent

- **No specialist or fee metadata in the observation.** The seed-1 probe reports `observationMentionsConsult: false` and `observationMentionsSpecialist: false` on a fresh run; `JSON.stringify(observation)` has no "specialist" substring. `observationMentionsFee: true` comes only from generic finance/cash fields, not consultation fees.
- **`manage_consultation status` publishes only names.** `registry/consultation.ts:69` returns `Object.keys(SPECIALISTS)` — six ids, no `costCents`, `lagDays`, `accuracy`, `bias`, or allowed topics. The probe's `statusSpecialists` is `["vet", "agronomist", "nutritionist", "accountant", "lawyer", "union_rep"]` and `statusRequestKeys` omits `costCents`.
- **No reply-ready signal.** `consultationAlerts` filters to `request.suggestion === undefined` (`consultation.ts:322`), so once the night pass resolves a reply the alert disappears. The reply-visibility probe found no `CONSULT_REPLY_READY` in observation notices; the only remaining consult alert says `Consult reply pending from vet`. The agent has to poll `status` to discover a reply exists.

## Fix

1. Add a `consultation` view to `src/farmbench/engine/observe.ts#buildObservation` carrying, per specialist, `costCents`, `lagDays`, `accuracy`, `bias` and allowed topics from `src/farmbench/engine/consultation.ts#SPECIALISTS`, plus each request's `arrivalDay`, `confidence` and `suggestion`.
2. Change `src/farmbench/engine/consultation.ts#consultationAlerts` to keep resolved requests with a `ready` kind that names `manage_consultation` with `action=status`, so the observation advertises the reply rather than silently dropping it.
3. Enrich `src/farmbench/tools/registry/consultation.ts` status data to return one profile object per specialist (fee, lag, accuracy, scope) instead of `Object.keys(SPECIALISTS)`.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:667`, `#consultationAlerts:112,956`; `src/farmbench/engine/consultation.ts#SPECIALISTS:16-65`, `#consultationAlerts:314-335`; `src/farmbench/tools/registry/consultation.ts:64-83`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:345-352`; seed-1 probe fields `observationKeys`, `observationMentionsConsult`, `observationMentionsSpecialist`, `obsConsultAlerts`, `statusSpecialists`, `statusRequestKeys`.
