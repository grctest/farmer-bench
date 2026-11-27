# Stage 2 — What it actually does versus what it only records

**Verdict: not functional for the advertised nutritionist effect.** Booking yields a bounded reply string, but the consultation never touches feed inventory, FCR, mineral balance or herd state. The only engine consumer of any consultation suggestion is crop/agronomist-specific (`field-work-resistance.ts:127-153`); the nutritionist has no such consumer.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Consult produces a suggestion on `consult.reliability` and confidence | `src/farmbench/engine/consultation.ts:282-324` (`advanceConsultationNight`), `:300-306` (`uniform(seed,'consult.reliability',...)`) | source-verified | Executed / Effective | Pass (reply produced) |
| Consult does not change feed inventory, FCR or herd state | `requestConsultation` mutates only consultations + ledger + cash (`:263-274`); `advanceConsultationNight` mutates only consultations + notices (`:331-344`) | source-verified | Effective | Pass (no side effect — intended separation) |
| Real effect must come from a subsequent ration/feed action | Real ration paths exist independently: `src/farmbench/tools/registry/inputs.ts:480` (`mix_tmr`), `src/farmbench/tools/livestock/livestock.ts:17` (`manage_livestock` `feed`), `src/farmbench/tools/livestock/registry-livestock.ts:400` (`evaluateRation`) | source-verified | Effective | Fail — none reads a nutritionist reply |
| No hidden caller turns advice into a free ration change | Only suggestion reader: `src/farmbench/tools/registry/field-work-resistance.ts:127-153` filters `specialistId === 'agronomist' && topic === 'crop'` | source-verified | Executed | Pass (no hidden mutation; also no intended one) |
| Conflict-driven advice distinguishable from executed action | `conflictOfInterest` persisted at `consultation.ts:244`; suggestion forced to `seek_second_opinion` at `:319-322`; status exposes both at `registry/consultation.ts:77-79` | source-verified | Observable | Pass (distinguishable), Fail (no action path) |
| Fee alone never improves production | No production field written in either consultation function (`:263-274`, `:331-344`) | source-verified | Effective | Pass |
| `CONFLICT OF INTEREST = true` is provider-visible before action | Status tool exposes `conflictOfInterest` (`registry/consultation.ts:79`); observation does not (stage 11) | source-verified | Observable | Partial |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` with `action:'request'` / `action:'status'`; schema admitted keys `action|verb|specialistId|specialist_id|topic|subject|brief|question` generated at `src/farmbench/tools/registry.ts:243-256,392-413` from `input-schema-fallbacks.json` keys + `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:574-590`).
- **Registration / availability predicate.** `consultationToolEntries` once (`registry.ts:130`); M/A/E, no state prerequisite (`tools/registry/consultation.ts:22-24`; `registry.ts:498-517`).
- **Handler.** `invoke` → `requestConsultation(...)` (`tools/registry/consultation.ts:39-45`) or status projection (`:64-83`).
- **Engine mutation.** `requestConsultation` writes `ConsultationRecord` (`consultation.ts:233-245`) and a balanced `professional_fees`/`cash` posting (`:246-262`). `advanceConsultationNight` writes `confidence` and `suggestion` onto the record (`:323`) and a `CONSULT_REPLY_READY` notice (`:333-343`). Neither writes `herds`, `inventory`, `fields` or any FCR/mineral field.
- **Scheduler / Night caller.** `advanceConsultationNight(next, ctx.clock, ctx.seed)` inside the finance Night pass (`src/farmbench/engine/finance-system.ts:139`); finance is always in the standard system set (`src/farmbench/engine/systems.ts:136-154,206-215`) and runs via `runTick` (`src/farmbench/engine/tick.ts:80-105`).
- **Persisted state + invariants.** `consultations` seam is optional and canonically omitted (`consultation.ts:143-148`); `assertConsultationState` enforces ids/caps/ids-in-vocab (`invariants-extra.ts:1006-1044`), called from `assertStateInvariants` (`invariants.ts:133`) on tick (`tick.ts:102-104`) and persisted reads (`lat.md/remediation-state.md:15`, `committed-artifact`).
- **Observation / alert.** `consultationAlerts` (`consultation.ts:348-369`) feeds `buildObservation` (`observe-views.ts:2147`); `CONSULT_REPLY_READY` notice is emitted (`:340`) with no enabling tool (`observe-alerts.ts:1495-1547`). Reply content is only in `manage_consultation status`.
- **Ledger / NAV settlement.** One fee posting at request (stage 9); no second posting at reply, no feed-cost posting triggered by advice (none exists).
- **Exact source symbols / evidence class.** All `source-verified`; intent that "replies never publish hidden farm truth" is `committed-artifact` (`lat.md/information-programs.md:55`).
- **Runtime status.** Not re-probed; no dispatcher call authorized.

## Gap

NUT-001 (Critical): no live path connects a resolved nutritionist `suggestion` to a ration/feed/herd mutation. Advice and action are distinct products by design, but the action half of the nutritionist entity is missing, not merely deferred.
