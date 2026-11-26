# Stage 6 — Quality of service and enabling-tool gates

**Verdict: partially functional.** The brief/topic gates are enforced in the engine before charge, but the declared conflict is not surfaced at the point of action (observation), and no ration-change path is gated on the consultation at all — so a caller-supplied "diagnosis" has no gate to bypass because there is no coupled action.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `MIN_BRIEF_CHARS = 12` enforced by `requestConsultation` | `src/farmbench/engine/consultation.ts:80,209-212` | source-verified | Reachable | Pass |
| `nutrition` topic scope enforced; out-of-scope `VALIDATION_ERROR` | `consultation.ts:193-208`; `SPECIALIST_TOPICS` at `:99-108` | source-verified | Reachable | Pass |
| Conflict surfaced before agent accepts `treat`/`change_plan` | Status exposes flag (`tools/registry/consultation.ts:79`); observation does not (`consultation.ts:348-369`, `observe-views.ts:2147`) | source-verified | Observable | Fail |
| Ration change respects feed inventory and enabled tools | `mix_tmr` validates lots/units/integer kg (`tools/registry/inputs.ts:480-549`); `manage_livestock feed` uses `evaluateRation` (`livestock/registry-livestock.ts:400`) — both independent of consult | source-verified | Reachable / Effective | Pass for ration tools, Fail for coupling |
| Caller-supplied diagnosis cannot bypass gates | No `diagnosis`/`suggestion` argument in consult schema; crop consult gate exists only in `field-work-resistance.ts:127-153` for agronomist | source-verified | Effective | Pass (no bypass surface; also no intended path) |
| Conflict-driven advice is `seek_second_opinion`, not product buy | `consultation.ts:319-322` | source-verified | Effective | Pass |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` `action:'request'|'status'`; admitted keys include `brief`, `topic`, `specialistId` and aliases (`tools/registry.ts:243-256,392-413`; `input-schema-fallbacks.json`). No `diagnosis`, `confidence`, `suggestion`, `force` or `cost` key is admitted to the request handler (`tools/registry/consultation.ts:31-45`).
- **Registration / availability predicate.** M/A/E, no prerequisite (`tools/registry/consultation.ts:22-24`); state availability filter has no special case (`tools/registry.ts:498-517`). Ration tools are separately gated by inventory and `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485-517`; `inputs.ts:516-536`).
- **Handler.** Alias reads then `requestConsultation` (`tools/registry/consultation.ts:29-45`); rejection codes returned unchanged (`:58-62`).
- **Engine mutation.** All QoS checks occur before any mutation (`consultation.ts:190-226`); accepted request appends record and posts fee (`:246-274`). No ration/tool gating is performed because no ration action is invoked.
- **Scheduler / Night caller.** Reply resolution at finance Night (`finance-system.ts:139`); ration work, if any, is a separate tool call (stage 8).
- **Persisted state + invariants.** `assertConsultationState` validates brief non-empty, topic in `CONSULT_TOPICS`, suggestion in `CONSULT_SUGGESTIONS` (`invariants-extra.ts:1022-1036`); it does not re-check the 12-char minimum or nutritionist topic scope (NUT-007).
- **Observation / alert.** `consultationAlerts` emits id + specialist only (`consultation.ts:354-367`); conflict flag reachable only through `manage_consultation status` (`tools/registry/consultation.ts:79`). No `treat`/`change_plan` tool consults it.
- **Ledger / NAV settlement.** Failed QoS checks are uncharged (`consultation.ts:190-226`); accepted requests post once (`:246-262`).
- **Exact source symbols / evidence class.** All `source-verified`. "Conflict of interest is surfaced before the agent accepts" is prompt intent, not shipped behavior.
- **Runtime status.** Not re-probed.

## Gaps

- NUT-005 (Medium): conflict/brief/reply-day not in observation; agent must call a separate status tool before deciding.
- NUT-001 (Critical): because no ration action consumes the reply, there is no gate to apply conflict/inventory/tool checks to.
