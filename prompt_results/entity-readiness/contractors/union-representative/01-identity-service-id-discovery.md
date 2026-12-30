# 01 — Identity, service ID and discovery

## Scope

Verify the `union_rep` entry in `SPECIALISTS` carries topic `labour`, a 5,000¢
fee, the fastest 1-day reply lag, accuracy 0.80, bias 0.06; that
`consultationToolEntries` plus `exportToolSchemas` expose the standard request
exactly once; that the ID is not aliased to another specialist; and that fee,
lag and topic are discoverable before committing.

## Evidence matrix

| Gate | Public tool / action | Registration / predicate | Handler → engine | Persisted state | Observation | Check | Evidence |
|---|---|---|---|---|---|---|---|
| Catalog identity | — | `SPECIALISTS.union_rep` at `consultation.ts:83-90` | read by `requestConsultation` | `ConsultationRecord.specialistId`, `costCents`, `conflictOfInterest` | `manage_consultation status` `specialists[]` | pass | source-verified |
| Topic scope | `manage_consultation action=request` / `consult_union_rep` | `SPECIALIST_TOPICS.union_rep = ['labour']` (`:168-175`) | `requestConsultation` rejects any other topic | record only after acceptance | error envelope (detail dropped: URN-05) | pass | source-verified |
| Fee / lag / accuracy / bias | — | `costCents: 5_000`, `lagDays: 1`, `accuracy: 0.8`, `bias: 0.06`, `conflict: false` | `SPECIALISTS` constants | stamped on record (`costCents`) | `status.specialists[]` | pass | source-verified |
| Fastest lag | — | minimum of `{vet 2, agronomist 3, nutritionist 2, accountant 5, lawyer 6, union_rep 1}` | — | — | status table shows all lags | pass | source-verified |
| Exposed once (canonical) | `manage_consultation` | `consultationToolEntries` order 92.6, domain `observe`, phase `M/A/E`; no `available`/`prerequisite`, not placeholder | `consultationToolEntries[0].tool.invoke` | — | `availableToolsForState` admits in M/A/E | pass | source-verified |
| Exposed once (direct) | `consult_union_rep` | `consultationToolEntries` order 92.65, closed schema, `domain: observe`, phase `M/A/E` | invoke → `requestConsultation(state,'union_rep','labour',…)` | — | `availableToolsForState` admits in M/A/E | pass | source-verified |
| Alias | `request_consultation` | `consultationAliasToolEntries` order 92.61, delegates to canonical handler with `action=request` | canonical invoke | — | provider-visible | pass (documented alias; not a shadow) | source-verified |
| Export | `exportToolSchemas` | `providerVisibleTools()` filters `placeholder`/`agentSafe===false`; includes aliases | — | — | schema list holds `manage_consultation`, `consult_union_rep`, `request_consultation` | pass | source-verified |
| No cross-specialist alias | — | `isSpecialistId` uses `Object.hasOwn(SPECIALISTS, …)`; `consult_union_rep` hardcodes `'union_rep'`/`'labour'` | — | — | — | pass | source-verified |
| Pre-booking discovery | `manage_consultation action=status` | status branch always returns `specialists[]` | reads `SPECIALISTS`/`SPECIALIST_TOPICS` | none | fee, lag, accuracy, bias, conflict, topics | pass | source-verified |
| Schema-closed direct tool | `consult_union_rep` | `additionalProperties: false`; `anyOf` brief/question required; `requestKey`/`key`/`letterId` optional | reads `brief`/`question` via `stringArgAny` | — | — | pass | source-verified |

## Detail

`src/farmbench/engine/consultation.ts#SPECIALISTS` (`:83-90`):

```
union_rep: {
  label: 'Union representative',
  costCents: 5_000,
  lagDays: 1,
  accuracy: 0.8,
  bias: 0.06,
  conflict: false,
}
```

`SPECIALIST_TOPICS.union_rep = ['labour']`; `CONSULT_TOPICS` includes `labour`
(`:152-159`). Any other topic is rejected by `requestConsultation`
(`:394-406`) with `VALIDATION_ERROR`, `field: 'topic'`,
`reason: 'topic outside specialist scope'`.

Registration path: one canonical `manage_consultation` entry + one direct
`consult_union_rep` entry (both in `consultationToolEntries`, orders 92.6 and
92.65) + one provider-visible request-only alias `request_consultation`
(order 92.61, `consultationAliasToolEntries`). `consult_union_rep` is not a
second dispatcher; it calls the same `requestConsultation` engine function with
`union_rep`/`labour` hard-coded. `availableToolsForState` admits both names in
`M/A/E` with no `available` predicate, capacity gate or prerequisite. Neither
entry is a placeholder.

Discovery: the pre-booking profile is published by
`manage_consultation action=status` (`specialists[]` with `costCents`,
`lagDays`, `accuracy`, `bias`, `conflict`, `topics`). The `manage_consultation`
tool description also spells out "Union rep: 5000c, 1-day lag, 0.80 accuracy,
0.06 bias, no conflict, labour topic only; its advice gates payroll" and the
`consult_union_rep` description repeats the economics. `buildObservation` does
not publish a specialist table; the agent must call `status` or read the
description. That is a one-call discoverable path.

The specialist ID is a module constant. Consultation IDs are
`CONSULT-${yearIndex}-${day}-${suffix}` with a collision loop over `retained`
(`:522-528`), and `assertConsultationState` enforces uniqueness.

## Complete trace

- **Exposed:** `consult_union_rep` and `manage_consultation` are provider-visible
  (`providerVisibleTools`), exported (`exportToolSchemas`), available in
  `M/A/E`, and have closed schemas that admit the required `brief`/`question`.
- **Reachable:** in any `morning|afternoon|evening` phase, with cash ≥ 5,000,
  a 12–4,000-char brief, and an available annual specialist slot.
- **Executed:** `requestConsultation` validates specialist, topic, brief length,
  budget, cash and horizon, then stamps `id`, `costCents`, `briefQuality`,
  `arrival*`, `expires*` and `conflictOfInterest`.
- **Observable:** `consultationAlerts` publishes
  `specialistId`/`specialistLabel`/`topic`/`costCents`/`arrivalDay` on the
  pending card; `status` publishes the full specialist table.
- **Settled:** ledger debit/cash at request time; no duplication.
- **Edge:** `consult_union_rep` is not in `INFORMATION_DOMAIN_TOOL_NAMES` (URN-09)
  and request failures drop engine detail (URN-05).

## Status

**Fully functional** (source-verified; not runtime-probed).

## Findings

- URN-05 (Low): failure envelopes drop engine detail.
- URN-09 (Low): direct tool not front-loaded in the text prompt's tool list.
