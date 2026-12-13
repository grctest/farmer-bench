# Stage 1 - Booking

Buying a consult is exposed, reachable and executed: the tool validates a
scoped topic and graded brief, charges the catalog fee (vet fee scaled by
persisted standing), stamps a reply day, and persists a capped, uniquely
identified request. Caller-supplied fees do not exist in the schema.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_consultation` (`action`/`verb`, `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`, `requestKey`/`key`, `id`, `secondId`, `consultationId`; `allOf` requires an action and the request triple) | Registered in `TOOL_REGISTRY` via `consultationToolEntries`, order 92.6, domain `observe`, phase `M/A/E`, always available (no `available`/`prerequisite`) | `manage_consultation` invoke, case `request` | `requestConsultation` | N/A (synchronous) | `ConsultationState.requests` on `ExtendedSystemsState`; `assertConsultationState` validates caps, unique ids, published fee, brief length/quality, specialist/topic vocabulary | `consultationAlerts` pending rows (arrival day, brief quality, budget used/max) | Fee debits `professional_fees`, credits `cash`; cash re-read from the ledger balance | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`; `src/farmbench/engine/consultation.ts#requestConsultation` | source-verified |
| Reachable | Same schema; request branch requires `specialistId`+`topic`+`brief` (or aliases) via `allOf` | Cash gate `INSUFFICIENT_FUNDS`; health topic requires a livestock herd; specialist/topic scope is enforced from `SPECIALIST_TOPICS` | Same | Same | Same | Request appears in `status` with `enablingTool` | Same | Same | `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS`, `#SPECIALISTS` | source-verified |
| Executed | Same | Same | Same | Charges `feeCents = max(1, round(costCents x feeMultiplier))`; only the vet consults persisted vet standing (`reputationServiceFeeMultiplier`) | Reply resolution is `advanceConsultationNight` (stage 2) | `id = CONSULT-<year>-<day>-<index>`; `arrival = addInfoDays(requested, lagDays)`; rejects an arrival beyond the run horizon; 24-record cap and 6/specialist/year cap; 90-day identical-brief window and optional `requestKey` dedupe | Booking returns id, cost and arrival day | Balanced posting | `src/farmbench/engine/consultation.ts#requestConsultation`, `#MAX_CONSULTATIONS`, `#MAX_CONSULTS_PER_SPECIALIST`, `#DUPLICATE_BRIEF_WINDOW_DAYS` | source-verified |
| Caller-forged fee rejected | Schema has no fee/price field at all | `additionalProperties: false` | `requestConsultation` takes no fee argument | Fee derives from `SPECIALISTS` and persisted standing only | - | Invariant re-checks the catalog fee (vet within a 0.9-1.1 band) | - | - | `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` | source-verified |

## Published economics

`SPECIALISTS` (all source-verified at `src/farmbench/engine/consultation.ts#SPECIALISTS`):
vet 25,000c / 2-day lag / 0.90 accuracy / 0.04 bias / no conflict; agronomist
15,000c / 3 / 0.86 / 0.12 / conflict; nutritionist 12,000c / 2 / 0.82 / 0.10 /
conflict; accountant 20,000c / 5 / 0.88 / 0.02 / no conflict; lawyer 30,000c / 6
/ 0.84 / 0.03 / no conflict; union rep 5,000c / 1 / 0.80 / 0.06 / no conflict.

## Walk decision

- Each specialist has a published fee, lag and accuracy cap: **present**.
- A caller-forged fee or reply is rejected: **present** (no fee field; reply is
  written only by Night).
- Fully functional as a booking loop: **yes** (source-verified).

## Notes

- The vet is the only specialist whose fee falls with standing. The status
  readout publishes nutritionist and agronomist standing multipliers
  (`nutritionistConsultStanding`, `cropConsultantStanding`) that do not reduce
  their cash fee; recorded as F111-03 (Low) and cross-referenced with REP-01.
- `consult_union_rep` is a second, dedicated booking entry for the union rep
  (`consultationToolEntries` order 92.65) that delegates to the same
  `requestConsultation`; it adds no second ledger path.
