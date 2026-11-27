# Stage 6 — Quality of service and enabling-tool gates

**Verdict: partially functional.** `MIN_BRIEF_CHARS = 12`, `crop` topic scope and out-of-scope `VALIDATION_ERROR` are enforced by `requestConsultation`, and the conflict flag is persisted. However the conflict is surfaced only through the `status` tool after booking, and the real treatment gates (label/PHI/REI, sprayer cert, machine capacity) are enforced independently — the consultation's conflict is converted into a hard spray block rather than a disclosure before `treat`.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `MIN_BRIEF_CHARS = 12` enforced | `src/farmbench/engine/consultation.ts:80,209-212` | source-verified | Reachable | Pass |
| `crop` topic scope enforced; out-of-scope `VALIDATION_ERROR` | `consultation.ts:99-108,193-208` | source-verified | Reachable | Pass |
| Missing/short brief rejects `VALIDATION_ERROR` with no charge | `consultation.ts:209-212` (before ledger `:246`) | source-verified | Executed | Pass |
| Conflict surfaced to agent before accepting `treat` | `tools/registry/consultation.ts:79` (status only, after booking); no pre-action disclosure | source-verified | Observable | Fail (AGRO-001/003) |
| Label/PHI/REI and enabling `spray_field` gates still apply to real treatment | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS` (`tool-domains.md:29`); `field-work.ts:126-135` | source-verified | Effective | Pass |
| Caller-supplied diagnosis cannot bypass those gates | `sprayThresholdBlock` derives from state only (`field-work-resistance.ts:90-168`); no consult text is trusted as a gate override | source-verified | Effective | Pass |
| Conflict blocks treatment rather than merely disclosing bias | `field-work-resistance.ts:140-154` returns `BELOW_ACTION_THRESHOLD` on `seek_second_opinion` | source-verified | Effective | Fail (AGRO-001) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'request'` (`specialistId`, `topic`, `brief` + aliases) and `action:'status'`; real intervention via `spray_field`, `fertilise_field`, `record_crop_plan`, `scout_field` (`tools/registry/field-work.ts:120,349,388,1209`), each with its own schema.
- **Registration / availability predicate.** Consult tool always available in M/A/E (`tools/registry/consultation.ts:24`; `tools/registry.ts:498-517`); spray/plan tools phase- and state-gated separately.
- **Handler.** `tools/registry/consultation.ts:27-86`; topic/brief gates in engine `requestConsultation` (`consultation.ts:193-212`).
- **Engine mutation.** Booking only records the consult + ledger charge; no field/work-order mutation (`consultation.ts:246-274`).
- **Scheduler / Night caller.** Reply at Night (`finance-system.ts:139`); spray work orders run through the scheduler (`src/farmbench/engine/scheduler/index.ts#runScheduler`, `scheduler.md:31-35`).
- **Persisted state + invariants.** Consult seam validated `invariants-extra.ts:1006-1044`; spray label/capacity gates independent (`work-order-label-checks.ts`; `capacity.ts#capacityResourcesForState`, `scheduler.md:63-67`).
- **Observation / alert.** Conflict flag in `status` (`tools/registry/consultation.ts:79`) and `CONSULT_REPLY_READY` notice (`consultation.ts:340`); pending alert lacks conflict flag and enabling tool (AGRO-005); spray block names `manage_consultation` as enabling tool (`field-work-resistance.ts:149`).
- **Ledger / NAV settlement.** Consult fee stage 9; any real spray/fertilize posts its own costs through normal work-order settlement.
- **Exact source symbols / evidence class.** All `source-verified`; "out-of-scope topic rejected rather than silently answered" is `committed-artifact` (`consultation.ts:94-98` comment, `lat.md/information-programs.md:53-55`).
- **Named cross-checks.** `requestConsultation` `consultation.ts:183`, `SPECIALIST_TOPICS` `:99`, `sprayThresholdBlock` `field-work-resistance.ts:90`, `applySprayLabelChecks` `work-order-label-checks.ts`.

## Gaps carried forward

- AGRO-001 (Critical): conflict converted to unrecoverable spray veto.
- AGRO-003 (High): conflict branch makes reliability inert.
- AGRO-005 (Medium): conflict flag not in observation alerts.
