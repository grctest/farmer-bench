# Stage 4 — Tool exposure

**Question:** are rumour reads and event attendance registered, routed and callable from the public surface?

**Source-verified — yes.** Rumour reads arrive through `get_observation` (`registry/observe.ts:301`, order 0, phase `*`), assembled by `registry.ts:125` and dispatched by `runner/dispatcher.ts#findTool` (line 971). Event attendance is `attend_event` (`registry/info-events.ts#infoEventsToolEntries`, order 85, domain `observe`, phase `*`), spread into `infoEconomyToolEntries` (`info-economy.ts:1221`) and then into `TOOL_REGISTRY` (`registry.ts:136`).

The handler (`info-events.ts:33-86`) resolves an offer via `farmEventOffer`, rejects unknown ids, duplicate flags, wrong phase, insufficient owner hours and insufficient cash, debits the fee via `payCash`, records owner hours, and persists the granted flag into `extendedSystems.infoNetwork.knowledgeFlags`. It returns `attendance` and the full `knowledgeFlags` list.

Schema fallbacks for these tools are handled through the generic `action`/`eventId` aliases (`registry-types.ts#stringArgAny`), and `info-advice.ts` consumes the same `knowledgeFlags` block.

**Runtime status:** not probed (`bun` unavailable).

**Verdict:** functional. No finding.
