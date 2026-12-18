# Stage 5 - Pricing, rate curves and reputation

**Stage verdict: Partially functional.** The 15,000c fee is fixed by
`SPECIALISTS`, charged exactly once to `professional_fees`, and the
0.86/0.12 reliability model and brief-quality clamp are engine-owned. But the
published agronomist standing `price`/`terms` multipliers are never applied, and
the `crop_consultant` counterparty record is written and never read.

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365
days / 1,460 ticks. Runtime not re-probed.

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| Fee fixed by `SPECIALISTS` | `consultation.ts` line 47; `feeCents = max(1, round(costCents * feeMultiplier))` lines 471-474 | SV | Pass |
| Charged once to `professional_fees` | `postLedgerEntry` 523-539: debit `professional_fees` 15,000 / credit `cash` 15,000 | SV | Pass |
| Reply does not charge again | `advanceConsultationNight` has no ledger call (593-788) | SV | Pass |
| Reliability 0.86 with 0.12 bias, not caller-controlled | `SPECIALISTS` lines 49-50; `skill = accuracy * briefQuality`, `confidence` formula 621-631; tool args cannot set them (closed schema, handler ignores extras) | SV | Pass |
| `briefQuality = clamp(0.6 + len/200, 0.5, 1)` | line 497 `Math.min(1, Math.max(0.5, 0.6 + trimmed.length / 200))` | SV | Pass |
| Brief quality bounds the reply improvement | `skill` multiplies accuracy by quality (621), so quality can only raise confidence toward the published accuracy | SV | Pass |
| Conflict flag persisted and read | `conflictOfInterest: specialist.conflict` (518); invariant requires it equal the specialist flag (1598); read by spray gate (236) and alerts (1439) | SV | Pass |
| No brief/argument mints cash or inflates accuracy | fee is a constant; quality clamps at 1; no caller accuracy path | SV | Pass |
| Standing multipliers applied | `cropConsultantStanding` publishes `price` and `terms` (1671-1683) from `counterpartyReputationMultipliers`, but `feeMultiplier` is vet-only (465-470); no agronomist consumer exists | SV | Fail (AGR-AUD-06) |
| `crop_consultant` counterparty read | written on booking (566), reply (772) and cancel (1625); no reader anywhere else | SV | Fail (AGR-AUD-06) |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | request/status on `manage_consultation` | SV |
| Exact schema | fee/accuracy/bias are not arguments; status reports them (226-237) | SV |
| Handler | `request` 174-210; `status` 211-278 | SV |
| Engine mutation | fee 463-477, 523-547; confidence/suggestion 613-641; standing 548-580, 761-786 | SV |
| Scheduler/Night caller | reply at `finance-system.ts` 184 | SV |
| Persisted state | `costCents`, `briefQuality`, `confidence`, `conflictOfInterest`, `conflictNoted` on the record | SV |
| Observation/alert | `costCents`, `briefQuality`, `conflictOfInterest` on the consult alert | SV |
| Ledger/NAV | professional_fees expense; cash asset down 15,000c; NAV via `scoring.ts` 839 | SV |
| Standing readout | `cropConsultantStanding` reads `COUNTERPARTY.agronomist` (1677-1679) | SV |

## Detail

The confidence model is `clamp(0.3, 1, round((accuracy*briefQuality - bias +
(draw-0.5)*0.2) * terms * 1000)/1000)`. For the agronomist at maximum brief
quality this is 0.64-0.84; at the 12-character floor it is at most 0.5476, so a
minimal brief always produces `seek_second_opinion`.

The bias has two effects: it lowers confidence, and (because `conflict` is
true) it shifts `actionDraw` down by 0.12, which moves the index toward the
`treat`/`change_plan` buckets. Those buckets are then rewritten to
`seek_second_opinion` (694-700), so for the agronomist the net observable
effect of the bias shift is *more verification suggestions*, not more treatment
advice - contrary to the comment at 633-635.

Nothing in a brief or argument can set the fee, accuracy, bias, confidence or
standing: the record is built from engine constants and the handler never
reads caller values for them.

## Findings touching this stage

- **AGR-AUD-06 (Medium)** - standing is advertised but not priced; the
  `crop_consultant` reputation key is write-only.
- **AGR-AUD-01 (High)** - accuracy is never measured against farm truth.

## Not re-probed

No consult was booked. Fee and confidence statements are read from source.
