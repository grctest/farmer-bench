# Stage 12 - Information-source duality and commercial bias

**Stage verdict: Partially functional.** The same expert identity appears as
the paid `crop_consultant` advice source with the same 15,000c price and the
same 0.86/0.12 accuracy/bias and a declared conflict, as a distinct surface from
the `agronomist` specialist. The bias is modelled (value pulled by +0.12,
fidelity discounted to 0.9, error band widened), not treated as free truth.
But the two surfaces advise on different subject matter (the source has no
pest/disease topic at all), their lags differ (1 vs 3 days), and the
second-opinion correction exists only on the specialist side.

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365
days / 1,460 ticks. Runtime not re-probed.

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| Same expert appears as `crop_consultant` info source | `info-network.ts#PUBLISHED_ADVICE_SOURCES` lines 73-81: `id:'crop_consultant'`, `kind:'agronomist'` | SV | Pass |
| Priced 15,000c | line 77 `costCents: 15_000`; charged to `professional_fees` in `info-advice.ts` 628-647 | SV | Pass |
| Consistent accuracy/bias | 0.86 / 0.12 (lines 75-76) equals `SPECIALISTS.agronomist` 49-50 | SV | Pass |
| Conflict represented | `sellsRecommendation: true` (line 80); published as `conflictOfInterest` (`adviceObservation` 466; tool data 769) | SV | Pass |
| Bias modelled as bias, not truth | `value = truth*(1+bias) + noise*(1-accuracy)*|truth|` (442-445); `adviceQualityMultiplier` applies `(accuracy-bias)*0.9` (490-498); `adviceConflictDiscount` 0.9 (479-482) | SV | Pass |
| Distinct surfaces | specialist state in `extendedSystems.consultations`; source read is stateless advice with its own catalog entry and lag | SV | Pass |
| Lags consistent or justified | source lag 1 (line 78), specialist lag 3 (line 48); `information-programs.md` line 15 and `info-network.ts` 31-36 document them as separate clocks | SV | Pass by design, disclosed |
| Agent told advice may be self-serving | `conflictOfInterest` in the source list (370), read result (769) and advice observation (466) | SV | Pass |
| Second opinion corrects a biased recommendation | specialist: `resolve_second_opinion` clears the hold using `extension_bulletin` (`sellsRecommendation:false`, 63-71); info source: no correction path | SV | Partial (specialist only) |
| Same expert gives the same subject matter | source topics are market/weather/equipment (`ADVICE_TOPICS` 33-41, weather topics 74-80); no pest/disease topic exists | SV | Fail as a duality claim |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | `get_advice {sourceId:'crop_consultant', topic}`; `manage_consultation` for the specialist | SV |
| Exact schema | `get_advice` schema `info-advice.ts` 247-271 | SV |
| Registration/availability | `get_advice` phase `*`, readOnly declared false (it charges) | SV |
| Handler | `info-advice.ts` 274-803; specialist handler `consultation.ts` registry | SV |
| Engine mutation | advice posts professional_fees and records an advice read, pending signal and request key; specialist posts fee and record | SV |
| Scheduler/Night caller | delivered advice signals in `advanceAdviceNight` (`finance-system.ts` 185); consult reply line 184 | SV |
| Persisted state | `infoNetwork.adviceReads/pendingAdviceRequests/deliveredSignals`; `consultations.requests` | SV |
| Observation/alert | advice alerts and consult alerts are separate; `adviceAlerts` names `get_advice` | SV |
| Ledger/NAV | both debit `professional_fees` and credit `cash`; sale use of a price signal is capped at 100 bps (`market-advice.ts` 65, 521-555) | SV |

## Detail

The duality is real at the identity/economics level but not at the capability
level. The source's advice is grounded in engine state (`adviceTopicTruth`,
weather truth), while the specialist's reply is not grounded at all - the
source is the more competent "agronomist" of the two. The source also has a
subscription that waives its fee and removes its 1-day lag (`agronomy_service`,
`info-subscriptions.ts` 59-71), so the same expert is cheaper and faster as an
information source than as a specialist.

The bias is handled honestly on the source side: the reported value is pulled
by +12%, the error band is widened from published parameters (never the
realized draw), and the sale multiplier is clamped to ±1%, so a biased read can
move a quote only a little. The specialist's bias lowers confidence and shifts
the suggestion bucket, which (after the conflict rewrite) produces more
verification rather than more treatment.

## Findings touching this stage

- **AGR-AUD-01 (High)** - the specialist side is ungrounded while the source
  side is grounded.
- **AGR-AUD-07 (Low)** - no second-opinion/correction path on the source side;
  lags differ 1 vs 3 by design.

## Not re-probed

No advice read was purchased.
