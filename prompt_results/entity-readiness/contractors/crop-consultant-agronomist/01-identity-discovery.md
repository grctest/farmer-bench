# Stage 1 - Identity, service ID and discovery

**Stage verdict: Fully functional for the canonical `manage_consultation`
surface; Partially functional for the advertised `request_consultation` alias.**

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365
days / 1,460 ticks. Runtime not re-probed (no probe authorized).

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| Specialist id is exactly `agronomist` | `src/farmbench/engine/consultation.ts#SPECIALISTS` line 45 (object key); `SpecialistId = keyof typeof SPECIALISTS` line 88 | SV | Pass |
| Display name "Crop consultant" | `consultation.ts#SPECIALISTS.agronomist.label` line 46 | SV | Pass |
| Fee 15000c | line 47 `costCents: 15_000` | SV | Pass |
| Lag 3 days | line 48 `lagDays: 3` | SV | Pass |
| Accuracy 0.86 | line 49 `accuracy: 0.86` | SV | Pass |
| Bias 0.12 | line 50 `bias: 0.12` | SV | Pass |
| `CONFLICT OF INTEREST = true` | line 51 `conflict: true` | SV | Pass |
| `crop` topic routed to it | `consultation.ts#SPECIALIST_TOPICS` lines 160-169: `agronomist: ['crop']`; no other specialist claims `crop` | SV | Pass |
| Consult tool exposed once | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` lines 59-413 registers `manage_consultation` once; `TOOL_BY_NAME` throws on a duplicate (`registry.ts` lines 908-917) | SV | Pass |
| `request_consultation` exposed once | `consultationAliasToolEntries` lines 427-444; one alias entry in `ALIAS_TOOL_ENTRIES` (`registry.ts` 948-955) | SV | Pass |
| Complete schema for every handler action/argument/alias | `manage_consultation.inputSchema` lines 67-163 declares `action/verb`, `specialistId/specialist_id`, `topic/subject`, `brief/question`, `id/requestId`, `secondId/secondConsultationId`, `requestKey/key`, `consultationId`, closed with `additionalProperties:false` | SV | Pass with drift (see AGR-AUD-03) |
| Provider-visible through `exportToolSchemas` | `registry.ts#exportToolSchemas` lines 1157-1218 maps `providerVisibleTools()` (968-970), which includes `ALIAS_TOOL_ENTRIES` | SV | Pass |
| Reachable in the opening state / correct phase | `manage_consultation` has `domain: 'observe'`, `phase: 'M/A/E'`, no `available` predicate and no `prerequisite`; `availableToolsForState` (`registry.ts` 1054-1088) admits it in morning/afternoon/evening; the alias is appended when the canonical tool is admitted | SV | Pass |
| No placeholder or shadow registration | neither entry is `placeholder`; the alias shares the canonical handler (`invoke` delegates with `action:'request'`) | SV | Pass (single dispatcher; but see AGR-AUD-03) |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | `manage_consultation` (action `request`/`status`/`cancel`/`apply_advice`/`resolve_second_opinion`), `request_consultation` (alias, forced `request`), `consult_union_rep` (labour only, not this entity) | SV |
| Exact schema | Hand-written closed schema in `tools/registry/consultation.ts` lines 67-163; the alias spreads the same schema | SV |
| Registration | `registry.ts` line 149 spreads `consultationToolEntries` into `orderedTools`; line 949 adds the alias; `TOOL_REGISTRY` sorted once | SV |
| Availability predicate | phase `M/A/E`, no state predicate, no prerequisite domain; alias admitted iff canonical admitted | SV |
| Handler | `manage_consultation.invoke` lines 166-355 -> `requestConsultation` for `request`; `consult_union_rep.invoke` 378-410 | SV |
| Engine mutation | booking: consultations seam, ledger posting, `finance.cashCents`, reputation (see stages 2, 5, 9) | SV |
| Scheduler/Night caller | reply resolution in `src/farmbench/engine/finance-system.ts#createFinanceSystem` line 184 -> `advanceConsultationNight` | SV |
| Persisted state and invariants | `extendedSystems.consultations.requests`; `src/farmbench/engine/state/invariants.ts` line 198 calls `assertConsultationState` (`invariants-extra.ts` 1565-1648) | SV |
| Observation/alert | `ConsultationAlert` from `consultationAlerts` (1422-1521) is fanned into observation alerts at `observe-views.ts` line 5061 | SV |
| Ledger/NAV settlement | `postLedgerEntry` debit `professional_fees` / credit `cash` (523-539); NAV reads `finance.cashCents` at `scoring.ts` line 839 | SV |

## Discovery path

Before any consult exists, the agent discovers the specialist from the tool
description (`manage_consultation`, line 165, which publishes the Crop pricing
line) and from `manage_consultation action=status`, whose `specialists` array
maps every `SPECIALISTS` entry with fee, lag, accuracy, bias, conflict and
topics (lines 226-237). The observation itself carries no specialist catalogue
until status is called; there is no dedicated "agronomist office" or location
to visit. This is a deliberate menu-style discovery, but it means the agent
cannot see the agronomist's conflict flag in the observation without spending a
`status` round.

## Findings touching this stage

- **AGR-AUD-03 (Medium)** - the `request_consultation` alias publishes the full
  multiplexer schema and demands a redundant `action`/`verb` even though its
  handler hard-codes `action:'request'`.
- **AGR-AUD-15 (Low)** - committed acceptance test `AGRO-006` asserts reference
  identity between the alias and canonical tool objects; the current registry
  builds the alias as a copy, so `toBe` cannot hold statically. Not executed.

## Not re-probed

The dispatcher path (`invokeTool` -> `findTool` -> `validateToolArgs` ->
handler) is traced in source only. No dispatcher probe was run.
