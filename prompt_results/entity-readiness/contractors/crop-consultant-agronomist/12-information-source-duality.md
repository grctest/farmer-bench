# Stage 12 — Information-source duality and commercial bias

**Stage verdict:** Functional with caveats (source-verified; not runtime-probed).

The same expert appears twice as two distinct, documented surfaces:

- **Specialist** `agronomist` (Crop consultant): 15,000¢, 3-day reply lag,
  0.86 accuracy, 0.12 bias, `conflict: true`, `crop` topic only.
- **Information source** `crop_consultant`: 15,000¢, 1-day delivery lag,
  0.86 accuracy, 0.12 bias, `sellsRecommendation: true`.

Pricing, accuracy and bias are consistent. The lag differs (3 days for a paid
consultation reply vs. 1 day for an information-source visit); this is
explicitly documented in `lat.md/information-programs.md`, and the
`agronomy_service` subscription (42,000¢/yr) can waive the source visit fee and
reduce its lag — the specialist consult fee is never waived.

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler / mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Info source profile | `get_advice` `sourceId: 'crop_consultant'` + a topic (`yield`, `price`, `equipment`, …) | `infoAdviceToolEntries` order 54, phase `*`, `readOnly: false` | `adviceSource('crop_consultant')` → `{ accuracy: 0.86, bias: 0.12, costCents: 15000, lagDays: 1, ownerHours: 1, sellsRecommendation: true }`; `adviceObservation` pulls the reported value toward bias with noise scaled by `1 - accuracy`, publishes a coarse error band | `adviceReads` retained (16 cap) | `get_advice` returns `sources[]` with `conflictOfInterest: true`; `get_info_network` returns `adviceSources` with `sellsRecommendation: true` | visit fee debit `professional_fees`/`cash` (or waived by subscription) | `engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`, `#adviceObservation`, `#adviceQualityMultiplier`; `tools/registry/info-advice.ts#get_advice` | source-verified |
| Conflict modelled as bias | same | n/a | `adviceConflictDiscount` = 0.9 for `sellsRecommendation`; `adviceQualityMultiplier = clamp((accuracy - bias) * conflictDiscount, 0.15, 1)` = 0.666 for `crop_consultant`; reported value biased by `truth * (1 + bias) + noise` | per-read `bias`, `accuracy`, `errorBand` persisted | `conflictOfInterest` on the returned observation | n/a | `engine/info-network.ts#adviceBiasScore`, `#adviceConflictDiscount`, `#adviceQualityMultiplier`, `#adviceObservation` | source-verified |
| Subscription waives the visit fee | `subscribe` / `subscribe_renew` (`agronomy_service`) | `info-economy.ts` | `advisedVisitCostCents('crop_consultant', 15000, subscriptionRecords, current)` → 0 while active; `advisedLagDays(1, …, 'crop_consultant')` → 0 | `subscriptionRecords` persisted | `get_advice` price shows `coveredBySubscription: true` | fee waived; subscription paid once | `engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` (`agronomy_service`), `#advisedVisitCostCents`, `#advisedLagDays` | source-verified |
| Distinct surfaces | `manage_consultation` vs `get_advice` / `get_info_network` | separate tool entries | No code path conflates the specialist record with an advice read: `consultation.ts` reads `PUBLISHED_ADVICE_SOURCES` only via `adviceSource('extension_bulletin')` in `resolveSecondOpinion` | separate persisted seams (`consultations.requests` vs `infoNetwork.adviceReads`) | `status` lists `SPECIALISTS`; observation `infoNetwork.adviceSources` lists `crop_consultant` | separate ledgers | `engine/consultation.ts#SPECIALISTS`; `engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`; `engine/observe.ts` line 5730 (`adviceSources`) | source-verified |
| Self-serving advice disclosed | tool description + observation | n/a | Tool description states `conflict: true`, "disclosed bias"; `adviceConflictDiscount` applies; `get_advice` returns `conflictOfInterest` | n/a | `infoNetwork.adviceSources[].sellsRecommendation === true` | n/a | `tools/registry/consultation.ts#consultationToolEntries` (description); `engine/observe.ts` | source-verified |
| Second opinion can correct a biased recommendation | `manage_consultation action=resolve_second_opinion` | 92.6 | `resolveSecondOpinion` uses the non-conflicted `extension_bulletin` source (or a supplied second paid consult); `cleared` requires all actionable replies | `secondOpinion` persisted | alert carries `secondOpinion` | free (see AGRO-02) | `engine/consultation.ts#resolveSecondOpinion` | source-verified |

## Trace

1. **What the source actually models.** `adviceObservation` returns
   `value = truth * (1 + bias) + noise * (1 - accuracy) * max(1,|truth|)` with a
   coarse published `errorBand`. So `crop_consultant`'s advice is pulled 12%
   toward the product-selling direction and noisy at 14% of scale; it is never
   the hidden truth, and `value ± errorBand` cannot recover the truth.
2. **Discount chain.** `adviceQualityMultiplier('crop_consultant')` = round(min(1,
   (0.86 - 0.12) * 0.9), 3) = 0.666. That multiplier feeds the read's fidelity,
   tightening the noise band less than an unconflicted source.
3. **Duality consistency check.**
   - Fee: specialist 15,000 = source 15,000.
   - Accuracy: 0.86 = 0.86.
   - Bias: 0.12 = 0.12.
   - Conflict: `conflict: true` = `sellsRecommendation: true`.
   - Lag: 3 days (consultation reply) vs 1 day (source delivery) — documented as
     distinct latencies in `lat.md/information-programs.md` line 15 and unit test
     `AGRO-008`.
4. **Subscription interaction.** `agronomy_service` (42,000¢, 365 days) waives
   the `crop_consultant` visit fee and reduces its lag by 1 day, but cannot
   waive the specialist consultation fee or shorten the 3-day reply. That is a
   genuine economic alternative to paying per consult, not a hidden discount on
   the specialist.
5. **Recovery from bias.** After a conflicted `seek_second_opinion`, the agent can
   call `resolve_second_opinion` to reconcile against the non-conflicted
   `extension_bulletin` source (or book a second paid consult and pass its id);
   `sprayThresholdBlock` then permits spraying once `cleared`. The gap is the
   free/instant/re-rollable draw and the post-clear hint (AGRO-01/AGRO-02).

## Defects touching this stage

- **AGRO-02 (Medium):** the second-opinion source (`extension_bulletin`) is
  priced 0, lagged 3 days, and requires 0.25 owner hours when read through
  `get_advice`, but `resolveSecondOpinion` charges none of them and re-rolls the
  confidence draw each day until cleared.
- **AGRO-03 (Low):** the `crop_consultant` reputation key is written by the
  specialist path but not read; the source is standing-neutral by design (§
  `get_advice` description), so this is a readout inconsistency, not a pricing
  exploit.
