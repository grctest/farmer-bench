# Stage 1 — Identity, service ID and discovery

**Stage verdict: Pass** (identity and discovery). The provider-visible alias has a boundary-execution defect, reported under stage 3 as LAW-09.

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm (`buildStartingState(loadCatalogBundle())`) · horizon 365 days / 1,460 ticks. No runtime probe; every claim below is source-verified unless labelled otherwise.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | `SPECIALISTS.lawyer` = label `Lawyer`, `costCents` 30,000, `lagDays` 6, `accuracy` 0.84, `bias` 0.03, `conflict` false | source-verified | `src/farmbench/engine/consultation.ts#SPECIALISTS` (consultation.ts:69-76) |
| 2 | The lawyer is the most expensive and slowest specialist of the six (next: accountant 20,000/5; vet 25,000/2) | source-verified | consultation.ts:36-85 |
| 3 | `SPECIALIST_TOPICS.lawyer` is exactly `['contract']`, and `requestConsultation` rejects a topic outside the specialist's scope | source-verified | consultation.ts:160-169, 383-398 |
| 4 | `isSpecialistId` accepts only own keys of `SPECIALISTS` (no prototype trick) | source-verified | consultation.ts:91-93 |
| 5 | `manage_consultation` is one canonical registry entry; the lawyer is named only through it (plus the documented `request_consultation` alias); `consult_union_rep` hard-codes `union_rep` | source-verified | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` (consultation.ts:59-357, 358-412); alias table :32-34 |
| 6 | No duplicate/shadow registration: `TOOL_BY_NAME` throws on duplicate tool name, and `manage_consultation` appears once in `TOOL_REGISTRY` | source-verified | `src/farmbench/tools/registry.ts` (registry.ts:149, 844-917) |
| 7 | `providerVisibleTools` and `exportToolSchemas` publish the canonical entry and the alias exactly once each | source-verified | registry.ts:947-970, 1156-1171 |
| 8 | The exported `manage_consultation` schema is closed (`additionalProperties:false`) and admits `action`/`verb`, `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`, `id`/`requestId`, `secondId`/`secondConsultationId`, `requestKey`/`key`, `consultationId` | source-verified | registry/consultation.ts:67-163 |
| 9 | `status` publishes every specialist's fee, lag, accuracy, bias, conflict and topics before booking | source-verified | registry/consultation.ts:226-237 |
| 10 | The tool description itself publishes the lawyer's 30,000¢/6-day/0.84/0.03/no-conflict/contract-only terms | source-verified | registry/consultation.ts:164-165 |
| 11 | The lawyer's reply day is derivable before committing: `lagDays` is published and `addInfoDays` is a fixed 365-day calendar | source-verified | consultation.ts:478-481; `src/farmbench/engine/info-state.ts#addInfoDays` (info-state.ts:320-329) |
| 12 | The request ID is persisted in `extendedSystems.consultations.requests`; nothing resets that seam at a year boundary (only retention pruning can remove it) | source-verified | consultation.ts:268-320, 507-547; `src/farmbench/persistence/persisted-json.ts:139-140` |
| 13 | Cross-year arrival is refused before any fee posts | source-verified | consultation.ts:478-494 |

## Full trace

1. **Prompt/agent surface** → `manage_consultation` is in `INFORMATION_DOMAIN_TOOL_NAMES`, so it is front-loaded into the text prompt's 200-name slice (`src/farmbench/providers/prompt.ts:358`), and the full closed schema travels in the native tool channel.
2. **Registry** → `orderedTools` includes `consultationToolEntries` (`registry.ts:149`); `TOOL_REGISTRY` canonicalises the hand-written schema through `withDeclaredRequiredArgs` (`registry.ts:795-839, 844-904`), adding the `request`-scoped required alternatives from `CONDITIONAL_REQUIRED_TOOL_ARGS.manage_consultation` (`registry.ts:625-634`).
3. **Aliases** → `TOOL_NAME_ALIASES.request_consultation = manage_consultation` (`registry.ts:936-945`), and `consultationAliasToolEntries` adds a provider-visible alias whose invoke forces `action=request` (`registry/consultation.ts:427-444`). `findTool` checks the alias map first (`registry.ts:1002-1006`).
4. **Availability** → `manage_consultation` declares phase `M/A/E`, domain `observe`, no `available` predicate and no `prerequisite`, so `availableToolsForState` admits it in every interactive phase (`registry.ts:1053-1088`; `registry-types.ts#isToolAvailableInPhase` 152-163).
5. **Phases** → Night is non-interactive at the dispatcher (`src/farmbench/runner/dispatcher.ts:1242-1261`), so booking is a morning/afternoon/evening action while the reply resolves in the Night pass (stage 3 trace).
6. **Identity reads** → `manage_consultation action=status` returns `SPECIALISTS` entries with `costCents`, `lagDays`, `accuracy`, `bias`, `conflict` and `topics` (`registry/consultation.ts:226-237`), plus per-year and lifetime budget counters.
7. **Persistence** → the record lives in the optional `ExtendedSystemsState.consultations` augmentation (`consultation.ts:268-273`); the persisted JSON layer only requires `extendedSystems` to be a record (`persisted-json.ts:139-140`), so the fields survive snapshots. `assertConsultationState` validates each record (`invariants-extra.ts:1565-1648`).

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | Pass — one canonical `manage_consultation` entry (+ documented alias), correct domain, provider-visible, closed schema covers every handler action/alias, no placeholder or shadow entry. |
| Reachable | Pass — no opening-state prerequisite, no capacity/inventory/certification requirement, phase `M/A/E`, cash requirement handled at the fee step. |
| Discovery | Pass — fee, lag, accuracy, bias, conflict and topic are in `status` and in the tool description before booking. |

## Notes

- `lat.md/providers.md` concerns model-provider adapters, not paid specialists. The specialist table is documented in `lat.md/information-programs.md` §Professional consultations (lines 67-71), which names `SPECIALISTS`, `requestConsultation`, `advanceConsultationNight`, `consultationAlerts` and `assertConsultationState` consistent with the source.
- Identity is correct; the alias named in this stage is nonetheless unusable through the real dispatcher. That is an execution defect, not an identity defect, so it is scored in [stage 5](05-booking-lead-time-capacity.md) as **LAW-09**.

## Findings

- No stage-1 finding. See LAW-09 (stage 5) for the `request_consultation` boundary defect and LAW-13 (stage 5) for retention/ID durability.
