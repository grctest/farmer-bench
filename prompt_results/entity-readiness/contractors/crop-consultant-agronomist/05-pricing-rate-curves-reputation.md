# Stage 5 — Pricing, rate curves and reputation

**Stage verdict:** Functional with caveats (source-verified; not runtime-probed).

The 15,000¢ fee is fixed by `SPECIALISTS.agronomist.costCents` and charged once
to `professional_fees` (cash credit) at booking. For the agronomist the fee
multiplier is pinned to 1 — unlike vet and nutritionist, standing does not move
the price. Accuracy 0.86 and bias 0.12 are constants in `SPECIALISTS`; the reply
cannot be forged. `briefQuality` is clamped to `[0.5, 1]` by the documented
formula.

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler / mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Fixed fee | `manage_consultation action=request` | 92.6 | `feeMultiplier = 1` for agronomist → `feeCents = round(15000 * 1) = 15000`; `cash < feeCents` → `INSUFFICIENT_FUNDS` | invariant `catalogFeeOk`: non-standing-priced specialists must have `costCents === SPECIALISTS[id].costCents` | `status` returns `costCents: 15000`; alert carries `costCents` | `postLedgerEntry` debit `professional_fees` / credit `cash` once | `engine/consultation.ts#SPECIALISTS`, `#requestConsultation`; `engine/state/invariants-extra.ts#assertConsultationState` | source-verified |
| Same specialist `crop_consultant` price | `get_advice` `sourceId: 'crop_consultant'` | `infoAdviceToolEntries` order 54, phase `*` | `advisedVisitCostCents` charges `source.costCents` (15,000) unless covered by an active `agronomy_service` subscription (42,000¢/yr) | `adviceReads` persisted (16 cap) | `get_advice` sources row publishes `costCents`, `lagDays`, `accuracy`, `bias`, `conflictOfInterest` | debit `professional_fees` / credit `cash` (per `info-advice.ts` line 685) | `engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (`crop_consultant`); `engine/info-subscriptions.ts#advisedVisitCostCents`; `tools/registry/info-advice.ts#get_advice` | source-verified |
| Accuracy / bias | same as booking | n/a | `skill = accuracy * briefQuality` (0.86 × q); `confidence = clamp(round((skill - bias + (draw-0.5)*0.2)*terms*1000)/1000, 0.3, 1)`; `bias` also shifts `actionDraw` for conflicted specialists | `confidence` 0..1 invariant; `suggestion` membership; `conflictOfInterest === SPECIALISTS[id].conflict` | `status` publishes specialists; alert carries `suggestion`, `confidence` | n/a | `engine/consultation.ts#SPECIALISTS`, `#advanceConsultationNight` | source-verified |
| `briefQuality` clamp | request brief | 12-character minimum | `briefQuality = min(1, max(0.5, 0.6 + storedBrief.length/200))`; graded on the *retained* (trimmed) text | `briefQuality` 0.5..1 invariant | pending/advice alerts carry `briefQuality`; `status` returns it | n/a | `engine/consultation.ts#requestConsultation` | source-verified |
| No caller-controlled economics | closed schema | `additionalProperties: false` on `manage_consultation` and `request_consultation` | handler ignores `accuracy`/`bias`/`costCents`/`confidence`/`suggestion`/`arrivalDay` if supplied (schema rejects them on validation; direct engine callers also cannot set them) | invariants pin fee/conflict/accuracy-derived bounds | n/a | no path mints cash: fee only debits `professional_fees`/credits `cash`; refunds only equal `costCents` | `engine/consultation.ts#requestConsultation`, `#advanceConsultationNight` | source-verified |
| Standing readout | `manage_consultation action=status` | 92.6 | `cropConsultantStanding` reads `COUNTERPARTY.agronomist` and returns `{ score, band, price, terms }` | reputation state persisted on `state.reputation` | `status` publishes `cropConsultantStanding` | not in NAV | `engine/consultation.ts#cropConsultantStanding`; `engine/reputation.ts#counterpartyReputationMultipliers`, `#reputationBand` | source-verified |

## Trace

1. **Fee computation.** `feeMultiplier` is
   `reputationServiceFeeMultiplier` for `vet` and `nutritionist`, and `1`
   otherwise (including `agronomist`). The agronomist therefore always charges
   exactly 15,000¢; the invariant enforces that equality.
2. **One charge.** Only `requestConsultation` calls `postLedgerEntry` for the
   consult. `advanceConsultationNight` posts nothing. Cancellation reverses the
   charge (refund before arrival) or reclasses it to `losses` (forfeit after
   arrival).
3. **Published model binds the reply.** `confidence` is a deterministic function
   of `accuracy`, `bias`, `briefQuality`, the `terms` multiplier (vet only, so 1
   for agronomist) and a seeded draw. A caller cannot raise accuracy or bias.
4. **Brief-quality curve.** For the agronomist, `skill = 0.86 × q`. With
   `bias = 0.12` and a ±0.1 noise term, the reply is confident
   (`confidence >= 0.6`) when `0.86q - 0.12 + noise >= 0.6`, i.e. roughly
   `q >= 0.72` at worst-case noise → a brief of about 25+ characters. A minimal
   12–24 character brief therefore almost always returns
   `seek_second_opinion` (low confidence), which is the intended "detail earns a
   confident answer" curve.
5. **Conflict flag persistence.** `conflictOfInterest: true` is written on the
   record at booking; `conflictNoted: true` at resolution; `status` returns both.
6. **Standing readout drift.** `cropConsultantStanding` computes
   `price = reputationPriceMultiplier(score)` (0.95..1.05) and
   `terms = reputationTermsMultiplier(score)` (0.90..1.10), but the agronomist
   fee never uses them (AGRO-03).

## Defects touching this stage

- **AGRO-03 (Low):** `cropConsultantStanding().price`/`.terms` are published in
  `manage_consultation action=status` but never applied to the 15,000¢ fee
  (`feeMultiplier` pinned to 1); and `COUNTERPARTY.cropConsultant` is written on
  booking/reply/cancel but never read anywhere. The readout advertises a price
  multiplier that has no effect.
