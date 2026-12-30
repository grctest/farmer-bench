# 01 — Identity, service ID and discovery

## Scope

Verify the `accountant` entry in `SPECIALISTS`, its topic, fee, lag, accuracy,
bias and conflict flag, that the consultation surface is exposed exactly once
per provider-visible name with no shadow into the lawyer/union rep, that the
agent can discover the profile before booking, and that the specialist ID is
stable across a tick and year boundary.

## Evidence matrix

| Gate | Public tool / action | Registration / predicate | Handler → engine | Persisted state | Observation | Check | Evidence |
|---|---|---|---|---|---|---|---|
| Identity | none (constant) | `SPECIALISTS` in `consultation.ts` | `requestConsultation` reads `SPECIALISTS[specialistId]` | `ConsultationRecord.specialistId`, `costCents`, `conflictOfInterest` | `consultationAlerts` publishes `specialistId`/`specialistLabel` | pass | source-verified |
| Topic scope | `manage_consultation action=request` | `SPECIALIST_TOPICS.accountant === ['finance']` | rejects outside-scope topic with `VALIDATION_ERROR` | record only after acceptance | — | pass | source-verified |
| Exposed once (canonical) | `manage_consultation` | `consultationToolEntries` order 92.6, domain `observe`, phase `M/A/E`, no `available`/`prerequisite` | `consultationToolEntries` invoke | — | `availableToolsForState` in M/A/E | pass | source-verified |
| Exposed alias | `request_consultation` | `consultationAliasToolEntries` order 92.61, delegates to the canonical handler with `action=request` | canonical invoke | — | provider-visible with canonical | pass (documented alias, not a shadow) | source-verified |
| Export | `exportToolSchemas` | `providerVisibleTools()` filters `placeholder`/`agentSafe === false`; includes `ALIAS_TOOL_ENTRIES` | — | — | schema contains `manage_consultation` and `request_consultation` | pass | source-verified |
| No collapse into lawyer / union rep | — | `consult_union_rep` is the only direct specialist tool (labour only) | — | — | — | pass | source-verified |
| Discover profile pre-booking | `manage_consultation action=status` | status branch always returns `specialists[]` | reads `SPECIALISTS`/`SPECIALIST_TOPICS` | none | `costCents: 20000, lagDays: 5, accuracy: 0.88, bias: 0.02, conflict: false, topics: ['finance']` | pass | source-verified |
| Stable across tick/year | — | module constant | — | `requestedYearIndex`/`id` build from the clock, not from the name | — | pass | source-verified |

## Detail

`src/farmbench/engine/consultation.ts#SPECIALISTS`:

```
accountant: {
  label: 'Accountant',
  costCents: 20_000,
  lagDays: 5,
  accuracy: 0.88,
  bias: 0.02,
  conflict: false,
}
```

`SPECIALIST_TOPICS.accountant = ['finance']`; `SPECIALIST_TOPICS` is a closed
table, so any other topic is rejected with `VALIDATION_ERROR`, `field: 'topic',
reason: 'topic outside specialist scope'`.

The registration path is one canonical `manage_consultation` entry plus one
provider-visible alias `request_consultation`. The alias is a request-only
facade (own request-only schema, forces `action: 'request'`, reuses the same
handler); it adds no second dispatcher and no second ledger path. It is not a
shadow registration and does not collapse the accountant into another
specialist. `availableToolsForState` admits both names in `M/A/E`; there is no
`available` predicate, capacity gate or prerequisite on the consultation
tools. The accountant is not a `consult_accountant` direct tool (only the union
rep has a direct booking tool), which is consistent with the single-tool
design.

Discovery: the only pre-booking surface is
`manage_consultation action=status`, which lists every specialist with
`costCents`, `lagDays`, `accuracy`, `bias`, `conflict` and `topics`. The
observation does not include a specialist table; the agent must call
`status`. That is a discoverable path, though it is one call away.

The specialist ID is a module constant and is stamped on each record; year
rollover does not rewrite it. Consultation IDs use
`CONSULT-${year}-${day}-${suffix}` and remain unique through
`pruneResolvedForRetention`.

## Status

**Fully functional** (source-verified; not runtime-probed).

## Findings

- ACC-04 (High): the ready-reply alert later names wrong tools for finance
  advice; this does not affect identity/discovery.
