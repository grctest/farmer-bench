# Stage 3 — Second opinion

**Persona intent.** `resolveSecondOpinion` reconciles two **paid** replies from persisted state
rather than accepting the caller's preferred answer, so an advisory conflict-verification hold is
cleared only by corroboration.

**Evidence basis.** chosen seed `farmer-bench-111-second-opinion` (not consumed); rulesetId
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No dispatcher probe was run.

**Stage verdict: Partially functional.** The *two-reply* branch on current source is honest: it
reads two persisted consultation records, requires the same topic and an actionable, confident
pair, and writes `sourceIds`, `reconciled` and `cleared`. But the *no-second-id* branch resolves a
conflict hold from a free `extension_bulletin` seeded draw whose confidence floor is above the
clearance threshold, so it **always clears at zero cost**. The earlier topic restriction
(agronomist/crop and nutritionist/nutrition only) is **gone** in current source and is not
re-reported.

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | `manage_consultation action=resolve_second_opinion` with `id`/`requestId` and optional `secondId`/`secondConsultationId` is in the closed schema (`tools/registry/consultation.ts:79-82, 316-350`). |
| Reachable | Pass | A resolved reply with `suggestion !== undefined` and a matching `SECOND_OPINION_TOPICS` entry can be resolved in M/A/E; no cash is required at resolution time. |
| Executed | Pass | `resolveSecondOpinion` writes a `secondOpinion` object onto the target record (`consultation.ts:1167-1176`). |
| Effective | **Fail** | With `secondId` omitted, clearance comes from `adviceSource('extension_bulletin')` — a cost-0 source — and `cleared` is true for every possible draw (F111-01). |
| Observable and recoverable | Pass-with-caveat | Alerts publish `secondOpinion.sourceIds`, `cleared`, `reconciled` (`consultation.ts:1450-1461`), so the free-bulletin path is visible as `sourceIds:['extension_bulletin']`, `reconciled:false`; but the gate consumes `cleared` without checking provenance. |
| Settled and durable | Pass | `costCents: 0` on the result, no ledger entry, record persisted under `consultations.requests`; invariant permits the field. |
| Repeatable and economical | Pass-with-caveat | One `secondOpinion` per record (precondition rejects when already set), so replay cannot reclear; however a second paid reply is not required at all (F111-01). |

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Two-reply reconciliation | `manage_consultation`, `action=resolve_second_opinion`, `id`, `secondId` | same single tool, order 92.6, phase `M/A/E` | `secondId !== id` → look up both persisted records; require resolved `suggestion`, same topic, actionable pair (not `seek_second_opinion`, confidence ≥ 0.6); confidence = min of both | writes `secondOpinion` with `sourceIds:[id,secondId]`, `reconciled:true`, `cleared` = both actionable and source non-selling | none (synchronous tool) | `consultations.requests[].secondOpinion`; invariant does not validate its shape | `status.requests[].secondOpinion` + alert `secondOpinion` | `costCents:0`, no ledger | `engine/consultation.ts:1084-1102, 1105-1143`; `tools/registry/consultation.ts:316-350` | source-verified |
| Free-bulletin branch | same action, `secondId` omitted (or equal to `id`) | same | `adviceSource('extension_bulletin')`, draw on `consult.reliability` with key `second:<id>`; confidence = clamp(accuracy−bias+(draw−0.5)×0.1); `cleared = !sellsRecommendation && confidence ≥ 0.6` | writes `secondOpinion` with `sourceId:'extension_bulletin'`, `cleared` | none | same field, no `reconciled`, no `sourceIds` | alert shows `sourceIds:['extension_bulletin']`, `reconciled:false` | `data.costCents:0` — no fee, no second booking | `engine/consultation.ts:1144-1166, 1175`; `engine/info-network.ts:63-71, 135-143` | source-verified |
| Topic gate | n/a | n/a | `SECOND_OPINION_TOPICS` maps all six specialists; precondition requires target topic to match its mapping | none | n/a | n/a | n/a | n/a | `engine/consultation.ts:1068-1077, 1096-1102` | source-verified |
| Downstream consumers | `manage_consultation action=apply_advice`, `spray_field` | field-work / consultation tools | `applyNutritionistAdvice` requires `secondOpinion?.cleared === true` on a conflicted reply; crop spray gate requires `secondOpinion?.cleared === true` to lift a conflict hold | applies ration / allows spray | n/a | reads persisted `secondOpinion` | enablingTool hint `resolve_second_opinion` | n/a | `engine/consultation.ts:877-889`; `tools/registry/field-work-resistance.ts:220-254` | source-verified |
| Payroll consumer | `pay_payroll` | `laborPayrollToolEntries`, order 49.9 | `unionRepLabourBlock` reads only suggestion/confidence/stale — **ignores `secondOpinion.cleared`** | none | n/a | n/a | hint still says `resolve_second_opinion` | n/a | `engine/consultation.ts:1247-1318`; `tools/registry/labor-payroll.ts:51` | source-verified |

## Trace details

1. **The honest path.** When the caller supplies a *different* `secondId`, the handler finds that
   second consultation in `consultationsFor(state)`, requires it to be resolved, to share the
   target topic, and to be actionable at confidence ≥ 0.6; the target must likewise be actionable
   or a genuine `seek_second_opinion` hold at confidence ≥ 0.6. Confidence is the *minimum* of the
   two, never the caller's preferred value. This satisfies "reconciles two replies from persisted
   state."
2. **The bypass (F111-01).** When `secondId` is absent, the handler skips all of that. It uses
   `adviceSource('extension_bulletin')`, whose published row is `accuracy: 0.78, bias: 0.02,
   costCents: 0, sellsRecommendation: false` (`info-network.ts:63-71`). The confidence formula is
   `0.78 − 0.02 + (draw − 0.5) × 0.1`, so the raw value lies in **[0.71, 0.81]** for every uniform
   draw; the 0.3..1 clamp and 3-decimal rounding leave it above 0.6. Therefore
   `cleared = true` **deterministically**, at zero cost, with no second paid consultation. This is
   source-derived arithmetic proving the bypass; no runtime probe was needed to establish it.
3. **Precondition scope.** The guard only checks topic mapping, a resolved suggestion, and the
   absence of an existing `secondOpinion` (`:1096-1102`) — it does not require the target's
   suggestion to be `seek_second_opinion`. A confident reply can also be annotated, though no gate
   currently consumes that annotation for a confident reply.
4. **What clearance unlocks.** `applyNutritionistAdvice` (`consultation.ts:877-889`) and the crop
   spray gate (`field-work-resistance.ts:234-254`) both key on `secondOpinion?.cleared === true`, so
   the free bulletin directly unlocks a ration change or a spray that the paid advice had held.
   The contract-review sale gate never reads `secondOpinion` (stage 4), and the payroll gate never
   reads it (F111-05).
5. **Resolved part of the old finding.** Current `SECOND_OPINION_TOPICS` (`consultation.ts:1068-1077`)
   includes vet, agronomist, nutritionist, accountant, lawyer and union rep — the old
   "agronomist/crop and nutritionist/nutrition only" restriction is absent and is listed under
   *Resolved since prior audit* in `findings-and-fixes.md`.

## Findings

- **F111-01 (Medium, still open):** free-bulletin clearance without a second paid reply.
- **F111-05 (Low):** union-rep payroll hold ignores a reconciled second opinion.

## Not established

- Whether a real agent would exploit the no-second-id branch more often than the two-reply branch;
  source proves the branch exists and always clears, not the provider's call distribution.
- Runtime behaviour of `resolve_second_opinion` — not re-probed per operator instruction.
