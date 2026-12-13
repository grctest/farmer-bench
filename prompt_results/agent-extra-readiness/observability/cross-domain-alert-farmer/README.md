# Cross-domain alert fan-in audit

Prompt source: `prompts/extra-prompts/observability/06-cross-domain-alert-farmer.md`.
Lens: the alert fan-in preserves severity order, uniqueness and late-activating
seams.

## Method

Source-only audit. Per `prompt_results/_rerun/RULES.md` no app run, dispatcher
probe, live provider, test suite or full check chain was executed; findings
cite `file#symbol` with their caller chain and runtime behaviour is marked
**not re-probed**. Docs read: non-test `lat.md` only
(`tools.md#Observations`, `engine-support.md#Zones and spatial readers`) plus
`README.md`.

## Verdict

PASS WITH FINDINGS. The fan-in is broad (~40 feeds), deterministic and
severity-sorted; late-activating domains are naturally included because every
feed is recomputed from current state each build. The defects are that the
observation list is never de-duplicated, no merged alert can actually carry the
`critical` tier (zone criticality is downgraded to `high`), and the enabling
tool inferred from message text is not validated.

Severity counts: **4 Medium, 1 Low** (5 findings).

## Documents

| File | Stage |
| --- | --- |
| `stage-01-tool-exposure.md` | 1. Tool exposure |
| `stage-02-alert-sources.md` | 2. Alert sources |
| `stage-03-fan-in.md` | 3. Fan-in |
| `stage-04-severity-order.md` | 4. Severity order |
| `stage-05-uniqueness.md` | 5. Uniqueness |
| `stage-06-late-activating-seams.md` | 6. Late-activating seams |
| `stage-07-action.md` | 7. Action |
| `stage-08-evidence-and-settlement.md` | 8. Evidence and settlement |
| `findings-and-fixes.md` | Severity-ranked findings with exact fixes |
| `verification.md` | Evidence trail and environment limitations |

## Key source anchors

- `src/farmbench/engine/observe-views.ts#buildObservationTail` (line 4246;
  fan-in at 4386-4455)
- `src/farmbench/engine/observe.ts#buildObservation` (line 3336; merge at
  3964-3972)
- `src/farmbench/engine/observe-alerts.ts#alertPriority` (line 4073),
  `#domainObservationAlerts` (line 2788), `#byId` (line 4082)
- `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (line 544),
  `#ZoneAlert` (line 473)
- `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (line 40)
- `src/farmbench/providers/prompt.ts#selectPromptAlerts` (line 277)
