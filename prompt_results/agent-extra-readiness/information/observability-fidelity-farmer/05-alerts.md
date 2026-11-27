# Stage 5 — Alerts

This stage asks whether alerts leak fidelity-derived values or hidden canonical truth.

## Alert sources

`src/farmbench/engine/observe.ts#buildObservation:667` assembles alerts from canonical state only (domain alert helpers such as `farm-security#securityAlerts`, `wildlife#wildlifeAlerts`, `operations-log#operationsLogAlerts`, all listed in the non-test lat.md docs). Probe §8 showed the seed-1 opening observation has `alerts: []` at `full`, so there is no canonical alert to leak at baseline.

## Fidelity-created alert (observed)

`src/farmbench/runner/observability.ts#ambiguousAlerts:150-165` appends a record that does not exist in canonical state:

```
{ id:'observability:ambiguous-alert', kind:'event',
  message:'Conflicting records: the last field report and sensor reading disagree; re-check before acting.',
  severity:'medium' }
```

It is added when `unitDraw(`${baseKey}:ambiguity`) < 0.5` (line 155). Probe §2 (purity probe) found it injected at `tick=3` for seed `1` `noisy`, alongside the one canonical alert. The alert is severity `medium`, so it does not become a 3-strike phase lock via `src/farmbench/runner/phase-controller.ts#criticalAlertIds`; it is advisory.

`delayed` (`observability.ts:209-213`) *withholds* alerts whose `expiresAtTick` is in the future, and `missing` can drop whole records from `alerts` through `MISSING_RECORD_KEYS:271-295`. Those are presentation-only withholdings; they do not reveal hidden truth.

## What works

- No canonical field value is copied into an alert by any fidelity level; the transform only adds the fixed message above or filters existing alerts.
- The injected alert carries a distinct `observability:` id prefix, so a careful consumer can tell it is not a canonical record.
- `applyAgentObservability` does not synthesize alerts in generic read payloads (probe: synthetic read payload alerts `["A-1"]` unchanged at `noisy`); it only adds the root `observability` metadata.

## What is broken or risky

- The fabricated alert says records "disagree" even when the canonical observation has zero conflicting records (probe §8: baseline `alerts=[]`). It is a fidelity-invented canonical-looking event in the agent view (F5).
- There is no tool that lets the agent resolve the claimed conflict against canonical truth: probe §9 found 403 tools, none exposing an unprojected observation or the active projection policy beyond the prompt note.
- Because read-tool payloads are projected (Stage 4), a `get_zone_alerts`/`get_observation` payload at `delayed` can silently omit a still-live alert; the agent is told only "current-day postings and events are withheld" at the top of the observation.

## Fix direction

Tag the synthetic record with an explicit `source:'observability'` (and keep it out of any alert-count invariant), and add a read-only `get_canonical_alerts` tool that returns unprojected canonical alerts. Ensure `criticalAlertIds` ignores any `observability:`-prefixed id even if a future level raises its severity.
