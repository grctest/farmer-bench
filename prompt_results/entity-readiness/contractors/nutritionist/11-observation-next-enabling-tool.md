# Stage 11 - Observation and the next enabling tool

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Does `buildObservation`/`runTick` disclose the pending consult, reply day, budget used,
brief quality, conflict flag and the `CONSULT_REPLY_READY` notice? Is the suggestion one
of the five values? Does low confidence or conflict drive `seek_second_opinion`? Does the
observation name the concrete next feed action?

## Evidence matrix

| Gate | Evidence | Result | Class |
|---|---|---|---|
| Alerts reach observation | `observe-views` fans `consultationAlerts(state)` into `alertFanIn` (`src/farmbench/engine/observe-views.ts:5036-5107`), carried by `buildObservation` (`src/farmbench/engine/observe.ts:4679-4687`) | Pass | source-verified |
| Pending context | Pending alert carries specialist/label/topic, arrival day and year, `briefQuality`, `conflictOfInterest`, `costCents`, `used`/`max`, `perSpecialist`/`maxPerSpecialist`, `lifetimeUsed` (`consultation.ts:1432-1479`) | Pass | source-verified |
| Reply context | Advice alert carries `suggestion`, `confidence`, `replyState:'ready'`, conflict note (`:1481-1500`) | Pass | source-verified |
| Reply notice | `CONSULT_REPLY_READY` written at resolution (`:749-759`), mapped to `manage_consultation` (`src/farmbench/engine/observe-alerts.ts:4501`) | Pass | source-verified |
| Bounded suggestion | Union type `CONSULT_SUGGESTIONS` (`:171-180`) and invariant membership (`invariants-extra.ts:1612-1615`) | Pass | source-verified |
| Low confidence -> verify | `confidence < 0.6 -> 'seek_second_opinion'` (`:638-641`) | Pass | source-verified |
| Conflict -> verify | Not for the nutritionist (only crop is overridden, `:694-700`) (NUT-H3) | Gap | source-verified |
| Concrete next action | `consultEnablingTool` returns `spray_field`/`record_crop_plan`/`scout_field` for a nutrition reply (`:1186-1199`), used on alerts (`:1488`) and status (`registry/consultation.ts:264`) (NUT-H1) | Gap | source-verified |
| Expired state | Only union-rep labour replies get an `expired` alert (`:1501-1519`) (NUT-L4) | Gap | source-verified |

## Full trace

1. At Night, `advanceConsultationNight` writes the reply and a stable-id notice
   `NOTICE-CONSULT-<id>`.
2. The next observation includes the pending or ready alert through the fan-in, and the
   notice through the notice slice; the notice code resolves to a real tool.
3. The alert is the agent's primary view of the paid reply: it names the reply day before
   arrival and the suggestion after.
4. The enabling tool is the flaw: for the nutritionist it points into the crop toolchain,
   not to `apply_advice` or a feed/mineral tool. An agent following the observation cannot
   consume the advice.
5. Once a non-union reply expires it silently leaves the alert list; status still shows it.

## Findings

- **NUT-H1** (High): wrong enabling tool for nutrition replies.
- **NUT-H3** (High): conflict does not drive verification.
- **NUT-L4** (Low): no expired alert for nutrition replies.

## Stage result

**Partial.** Every advertised field is disclosed and the notice is live; the next-action
hint is wrong and the conflict is not reflected in the suggestion.
