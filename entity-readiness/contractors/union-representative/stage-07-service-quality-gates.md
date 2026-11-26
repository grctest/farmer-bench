# Stage 7 — Service quality and gates

**Stage verdict: Not functional (no labour gate).** A low draw does degrade the
reply to `seek_second_opinion`, but no wage, working-condition, cost or
compliance gate consumes a `labour`/`union_rep` reply. The only advice consumer
in the codebase is explicitly scoped to the agronomist's `crop` advice.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Low draw lowers confidence and forces `seek_second_opinion` | `src/farmbench/engine/consultation.ts:307-323` | source-verified |
| Confidence floor 0.3, ceiling 1; suggestion from closed 5-item vocabulary | `consultation.ts:308-322`, `:111-119` | source-verified |
| Only gate reading consultation advice filters `topic==='crop' && specialistId==='agronomist'` | `src/farmbench/tools/registry/field-work-resistance.ts:127-153` | source-verified |
| No `union_rep`/`labour` consumer found anywhere in `src/` | repo-wide scan of `consultationsFor`, `.suggestion`, `.confidence` | source-verified |
| Advisory-only seams are an accepted documented pattern; unwired helpers are the finding | `lat.md/agent-readiness.md:27,41`; `lat.md/v6-remediation.md:43-47` | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `manage_consultation{action:'request',
  specialistId:'union_rep', topic:'labour', brief}`; `manage_consultation{
  action:'status'}` to read `confidence`/`suggestion`. No labour-decision tool
  declares `manage_consultation` as an enabling tool for `union_rep` advice.
  (The string `enablingTool:'manage_consultation'` at
  `field-work-resistance.ts:149` is attached to the crop-only spray gate.)
- **Registration / availability predicate.** `status` and the gate are always
  callable; there is no domain gate that requires a resolved union-rep reply.
- **Handler.** `registry/consultation.ts:64-83` (status projection).
- **Engine mutation.** None at read time; the advice values were written by
  `advanceConsultationNight` (`consultation.ts:319-323`).
- **Scheduler / Night caller.** `consultation.ts:299-323` from
  `finance-system.ts:139`. The draw is seed-addressed by `clock.day` and
  `reply:<id>` on `consult.reliability`, so a low roll deterministically
  degrades the label.
- **Persisted state + invariants.** `confidence`/`suggestion` persisted and
  bounded by `assertConsultationState` (`invariants-extra.ts:1031-1037`).
- **Observation / alert.** `status` publishes the two fields
  (`registry/consultation.ts:77-78`); `consultationAlerts` does not surface the
  suggestion content in observation (`consultation.ts:348-369`).
- **Ledger / NAV settlement.** The fee posts regardless of draw quality; a low
  draw produces the same 5,000¢ cost and no compensating outcome.
- **Exact source symbols.** `advanceConsultationNight` (`consultation.ts:282`),
  `CONSULT_SUGGESTIONS` (`:111`), `sprayResistanceDecision` consumer
  (`field-work-resistance.ts:127-153`), `consultationAlerts` (`:348`).

## Findings referenced

- **H-2** — poor draw changes only a label, not a wage/condition outcome.
- **M-4** — no freshness window; a stale low-confidence reply can still be read
  as current.
