# Gate 1 — Triggerable and reachable

A public state change creates the damage and the observation path is reachable by a real caller. Evidence class: **source-verified**; runtime not re-probed.

| Id | Damage / hidden state | Public trigger | Observation caller | Disclosure |
|---|---|---|---|---|
| O-BASE | Ordinary state | any tool | `get_observation` → `buildObservation`; provider prompt → `buildDayPrompt` | full observation |
| O-WD | Treatment withdrawal | `manage_livestock treat` | herd detail, sale-gate alert, deadline wall | `withdrawal` block, enabling tool |
| O-HOLD | Lot hold | feed-safety hold / spill | `get_food_safety_status`, lot refusal | code + enabling tool |
| O-SERVICE | Overdue machine service | skip service | `SERVICE_DUE` notice, shop alerts, capability `DUE_SERVICE` | machine id + cost phrase |
| O-DEADLINE | Contract/policy/lease deadline | signing / enrollment | `namedDates` → `namedDeadlines`, prompt deadline slice | due day + enabling tool |
| O-FORCED | Forced-liquidation window | bankruptcy or imminent | `forcedWindowDeadline` published by `buildObservation` | haircut gap + affected ids + enabling tool |
| O-TRUNC | Busy day / long prompt | many alerts/notices | `selectPromptAlerts`, trim steps, `truncatePromptToFloor` | retained critical floor |
| O-RESULT | Large tool result | big readout | `boundToolResultData`, `estimateJsonBytes` | critical preview under cap |
| O-DUP | Repeated notice | replayed settlement | `uniqueNoticeId` | one stable id |
| O-OBS | Reduced observability | `noisy`/`delayed`/`missing` run setting | `applyObservability` | level notes |
| O-FORGED | Unregistered enabling tool | persisted dead reference | `assertRegisteredToolsInstalled` at boot; `validateRegisteredToolReference` | pass-through before install, `UNKNOWN_TOOL` after |
| O-REFUSAL | Domain refusal | invalid call | `classifyToolError` → `DOMAIN_REJECTION_CODES` | `rejected` status, retryable |

The observation path is reached from the dispatcher (`get_observation`) and the provider loop (`buildDayPrompt`), both live callers in `src/farmbench/runner/dispatcher.ts` and `src/farmbench/providers/session.ts`. No scenario relies on a fixture-only helper.
