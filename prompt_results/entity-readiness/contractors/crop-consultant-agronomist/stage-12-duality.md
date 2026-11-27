# Stage 12 — Information-source duality and commercial bias

**Verdict: partially functional.** The same expert appears as the `crop_consultant` information source priced 15000¢ with `accuracy 0.86`, `bias 0.12` and `sellsRecommendation: true`, sold through a distinct `get_advice` tool that charges `professional_fees` and publishes the conflict. Pricing/bias are consistent across surfaces, but reply lag differs (1d vs 3d) and there is no path for a second opinion to correct a biased recommendation.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `crop_consultant` information source exists, priced 15000¢ | `src/farmbench/engine/info-network.ts:69-78` (`PUBLISHED_ADVICE_SOURCES`) | source-verified | Exposed | Pass |
| Accuracy 0.86, bias 0.12 match specialist | `info-network.ts:72-73`; `consultation.ts:29-30` | source-verified | Exposed | Pass |
| `sellsRecommendation: true` models conflict-of-interest | `info-network.ts:77`; surfaced `src/farmbench/tools/registry/info-advice.ts:268` | source-verified | Observable | Pass |
| Advice is noisy/biased, not free truth | `info-network.ts#adviceObservation` (hides `truth`), `#adviceBiasScore` `:331`, `:341` (`sellsRecommendation ? 0.9 : 1`); `info-advice.ts:176-204` | source-verified | Effective | Pass |
| Distinct tool surface from the specialist | `get_advice` `tools/registry/info-advice.ts:48` vs `manage_consultation` `tools/registry/consultation.ts:21` | source-verified | Exposed | Pass |
| Info-source cost charged once to `professional_fees` | `info-advice.ts:205-224` (debit/credit 15000¢), cash recomputed `:230-233` | source-verified | Settled | Pass |
| Info-source lag disagrees with specialist lag | `info-network.ts:75` (`lagDays: 1`) vs `consultation.ts:28` (`lagDays: 3`) | source-verified | Exposed | Fail (AGRO-008) |
| Second opinion can correct a biased recommendation | only crop-qualified specialist is the conflicted agronomist (`consultation.ts:99-108`); spray block repeats (`field-work-resistance.ts:140-154`) | source-verified | Repeatable | Fail (AGRO-001) |

## Full trace

- **Public tool / action + exact schema.** `get_advice` (`tools/registry/info-advice.ts:48`) with `sourceId`/`topic`; conflict/accuracy/bias returned in `data` (`:266-270`). Specialist surface `manage_consultation` (`tools/registry/consultation.ts:21`) is separate.
- **Registration / availability predicate.** `get_advice` registered in the info group; `manage_consultation` always available M/A/E (`tools/registry.ts:498-517`).
- **Handler.** `get_advice.invoke` selects `adviceSource(sourceId)` (`info-network.ts:132-140`), checks cash/hours (`info-advice.ts:120-141`), computes noisy `adviceObservation` (`:142-204`), posts the fee (`:205-224`).
- **Engine mutation.** Advice surface mutates ledger/cash/`adviceVisits`/worked hours (`info-advice.ts:225-252`); specialist surface mutates consult seam + fee (`consultation.ts:246-274`). Neither mutates crop state.
- **Scheduler / Night caller.** Advice read is synchronous; consult reply Night path `finance-system.ts:139`. `advisedLagDays` (`info-subscriptions.ts`) adjusts info staleness (`info-advice.ts:157-161`).
- **Persisted state + invariants.** `infoNetwork` seam and consultation seam each validated in the general invariant hub; source table is a constant `PUBLISHED_ADVICE_SOURCES`.
- **Observation / alert.** `conflictOfInterest: source.sellsRecommendation` published by `get_advice` (`info-advice.ts:268`) and in `observe-views.ts:927-938`; agent is told the advice may be self-serving.
- **Ledger / NAV settlement.** Both surfaces debit `professional_fees` 15000¢ once (`info-advice.ts:208-224`; `consultation.ts:246-262`); cash flows to NAV (`scoring.ts:508`).
- **Exact source symbols / evidence class.** All `source-verified`; "an input-selling agronomist is biased toward recommending more product" is `committed-artifact` (`info-network.ts:44-46`, `lat.md/information-programs.md:9-11`).
- **Named cross-checks.** `PUBLISHED_ADVICE_SOURCES` `info-network.ts:48`, `adviceBiasScore` `:331`, `get_advice` `info-advice.ts:48`, `SPECIALISTS.agronomist` `consultation.ts:25`.

## Gaps carried forward

- AGRO-008 (Low): lag drift 1d vs 3d.
- AGRO-001 (Critical): no second-opinion correction path.
