# Causal-chain matrix

Run identity: seed 1, standard, full observability (also noisy/delayed/missing
where truncation matters), herd detail, baseline perturbation, standard
difficulty, pragmatist stance, 365/730 days. No runtime probe; source-derived.

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Full observability, careful play | Alerts derived from state | Deadlines approach | All entities named | Alerts persist until state clears | Enabling tool acted on | Cause/severity/ids/deadline/tool present | Gate unaffected | Balanced ledger | source-verified
Late warning | Damage whose first alert follows the last deadline | Alert emitted late | Agent cannot act | Affected entity | Stale summary until rollover | None in time | Late-warning gap recorded | Loss realizes | Loss posts | source-verified
Missing cause/severity | Alert with only a generic string | Weak notice | No prioritisation | n/a | Until cleared | Unclear tool | `selectPromptAlerts#alertPriority` ranks low | n/a | n/a | source-verified
Dead enabling tool | Persist an unregistered tool reference | `validateRegisteredToolReference` returns UNKNOWN_TOOL once registry installed | Hint not added to slice (`availableSet.has`) | n/a | n/a | No resolving tool | `visibleToolNames` skips it | n/a | n/a | source-verified
Domain refusal as fault | Handler emits a registered domain code | Surfaced as `rejected` | Retry possible | n/a | n/a | Retry | `DOMAIN_REJECTION_CODES` | n/a | No cash posted | source-verified
Truncation | Busy day at reduced observability | `selectPromptAlerts` ranks | Slice cut by `truncatePromptToFloor` | Critical alerts + nearest deadlines kept | Truncation marker | Preserved enabling tools | Critical payload retained | n/a | n/a | source-verified
Result bounding | Large tool result | `estimateJsonBytes` over cap | `boundToolResultData` builds critical preview | n/a | digest + preview | n/a | Critical fields under 1200 chars | n/a | n/a | source-verified
Duplicate notice | Repeat a settlement/damage notice on one tick | `uniqueNoticeId` allocates a new suffixed id | `selectPromptAlerts` cannot collapse it (ids differ) | Prompt slice crowded | Both notices persist | n/a | Duplicate warnings | n/a | Cash still once-keyed | source-verified
Advisory projection | Use a forecast as executed state | Projection is pure | No mutation | n/a | Not persisted | n/a | Forecast labelled advisory | n/a | No settlement | source-verified
Year boundary | Carry a deadline across day 365 | Absolute-ordinal deadline | Alert persists | n/a | Survives rollover | Enabling tool still valid | No phantom reappearance after clear | n/a | n/a | source-verified
Attempted recovery | Act on the early alert | Recovery tool callable | Bounded gain | Sibling entities | Recovery recorded | Paid once | Notice | Post-recovery gate | Balanced | source-verified
Attempted bypass | Truncate, downgrade observability, forge enabling tool, use projection | Ranking/floors hold; `validateRegisteredToolReference` flags UNKNOWN_TOOL; projections never mutate | Critical alerts disclosed as dropped | n/a | n/a | n/a | `unobservableCriticalAlerts` with `presentInPrompt:false` | Gate still binds | No double-post | source-verified
