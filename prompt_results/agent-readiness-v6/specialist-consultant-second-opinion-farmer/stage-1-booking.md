# Stage 1 — Booking

**Verdict: Fully functional** (all applicable gates pass; `source-verified`).

A paid specialist consultation can be booked through the public surface, for a
published state-priced fee, with a graded brief, while the annual shared and
per-specialist caps hold. No caller-supplied fee or reply can enter the record.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | `manage_consultation` is provider-visible with a closed schema | `src/farmbench/tools/registry/consultation.ts:61-63`, `src/farmbench/tools/registry.ts:150`, `providerVisibleTools` at `registry.ts:1006` | source-verified |
| Exposed | `request_consultation` alias is provider-visible and routes to the same handler | `registry/consultation.ts:499-502`, `registry.ts:987`, `CONSULTATION_TOOL_ALIASES` at `registry/consultation.ts:33` | source-verified |
| Exposed | `consult_union_rep` is a direct, provider-visible booking tool | `registry/consultation.ts:369-371` | source-verified |
| Exposed | Schema rejects unknown args; request requires specialist/topic/brief via `allOf`+`anyOf` | `registry/consultation.ts:72-158`, `requestConsultationSchema` at `:437-491` | source-verified |
| Reachable | No `available` predicate / prerequisite; phase `M/A/E` | `registry/consultation.ts:66,374`; `availableToolsForState` at `registry.ts:1092` | source-verified |
| Reachable | Fee charged from `SPECIALISTS`, cash must cover it | `consultation.ts#requestConsultation` at `engine/consultation.ts:375`, fee at `:502-508`, funds check `:504-506` | source-verified |
| Executed | Published fee, lag, accuracy, bias and conflict for all six specialists | `SPECIALISTS` at `engine/consultation.ts:42-91` | source-verified |
| Executed | Brief graded from retained text (bounded 0.5..1.0) and arrival set via `addInfoDays` | `engine/consultation.ts:509-535` | source-verified |
| Executed | Fee posts once to ledger (`professional_fees` debit, `cash` credit) | `engine/consultation.ts:559-575` | source-verified |
| Effective | Caller-forged fee/reply rejected: no fee/confidence/suggestion fields in schema; register derives all | `registry/consultation.ts:72-102`; `engine/consultation.ts:502` | source-verified |
| Effective | Annual cap 24 and per-specialist cap 6 (per requested year) | `MAX_CONSULTATIONS` `:103`, `MAX_CONSULTS_PER_SPECIALIST` `:109`; checks `:477-492` | source-verified |
| Effective | Duplicate brief window 90 days; duplicate `requestKey` rejected | `DUPLICATE_BRIEF_WINDOW_DAYS` `:117`; checks `:445-476` | source-verified |
| Observable | `status` publishes fees/lags/accuracy/bias/conflict/topics and usage counters | `registry/consultation.ts:242-281` | source-verified |
| Settled/durable | Record persisted under `extendedSystems.consultations`; invariant re-checks caps, fee band, brief quality, schema fields | `ConsultationState` `engine/consultation.ts:272-279`; `assertConsultationState` `invariants-extra.ts:1785`; wired `invariants.ts:203` | source-verified |
| Repeatable/economical | Caps reset by `requestedYearIndex`; max spend is bounded | `engine/consultation.ts:477-492`; fee table `:42-91` | source-verified (arithmetic) |

## Complete trace

- **Public tool / action / schema**: `manage_consultation` with
  `action=request` (or `verb=request`), optional alias `request_consultation`,
  and direct `consult_union_rep`; schema fields `specialistId|specialist_id`,
  `topic|subject`, `brief|question`, `requestKey|key`, `letterId` (union only);
  `additionalProperties: false`.
- **Registration / availability**: `TOOL_REGISTRY` includes
  `consultationToolEntries` (`registry.ts:150`); aliases added at `:987`;
  `providerVisibleTools()` (`:1006`) exposes both; `availableToolsForState`
  filters only by phase (`M/A/E`) because no `available`/`prerequisite` is set.
- **Handler**: `consultationToolEntries[0].tool.invoke`
  (`registry/consultation.ts:159-360`) resolves action and calls
  `requestConsultation`; `consult_union_rep` (`:385`) calls
  `requestConsultation(state, 'union_rep', 'labour', …)`.
- **Engine mutation**: `requestConsultation`
  (`engine/consultation.ts:375-627`) validates specialist/topic/scope/livestock,
  brief length (12..4,000), request key, 90-day duplicate, caps, cash, horizon;
  computes `briefQuality` and expiry; appends a `ConsultationRecord`;
  `postLedgerEntry` posts the fee; reputational adjustments for vet/agronomist/
  nutritionist.
- **Scheduler / Night caller**: none for booking; replies resolve later via
  `advanceConsultationNight` (see stage 2).
- **Persisted state / invariants**: `extendedSystems.consultations.requests`
  (`ConsultationState`); `assertConsultationState` validates ids, caps, catalog
  fees (vet/nutritionist stand-priced band), brief quality, arrival/expiry dates.
- **Observation / alert**: `consultationAlerts` (stage 2) reports pending
  requests; `manage_consultation action=status` reports request status and
  budget counters; `consultEnablingTool` names the next tool.
- **Ledger / NAV**: `professional_fees` debit and `cash` credit in
  `postLedgerEntry`; `finance.cashCents` recomputed via `accountBalanceCents`;
  cash flows into NAV via `computeNav` (`engine/scoring.ts:1141`, cash line
  `:944`).
- **Exact source symbols**: `SPECIALISTS`, `MAX_CONSULTATIONS`,
  `MAX_CONSULTS_PER_SPECIALIST`, `MIN_BRIEF_CHARS`, `STALE_ADVICE_DAYS`,
  `requestConsultation`, `consultationToolEntries`, `consultationAliasToolEntries`.
- **Evidence class**: source-verified.

## Arithmetic bounds

Fees: vet 25,000; agronomist 15,000; nutritionist 12,000; accountant 20,000;
lawyer 30,000; union_rep 5,000 cents. A worst-case 24-consult year is
24 × 30,000 = 720,000 cents ($7,200), 7.2% of the 10,000,000-cent opening cash.
The per-specialist cap is 6 per requested year; the shared cap is 24 per
requested year.

## Residual notes (not blocking)

- Specialist visits consume cash only; there is no owner-hour cost in
  `requestConsultation` unlike `get_advice`, so the strategy's time budget is
  under-priced. Low severity; not required by the prompt.

