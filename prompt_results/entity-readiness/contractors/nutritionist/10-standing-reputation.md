# Stage 10 - Standing and reputation consequences

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Is nutritionist counterparty standing persisted, read and updated by the consultation?
Are 0.82 reliability and 0.10 bias applied consistently? Is the conflict flag durable and
observable rather than caller-supplied? Does `consult.reliability` reflect the recorded
accuracy? Is a second-opinion path available?

## Evidence matrix

| Gate | Evidence | Result | Class |
|---|---|---|---|
| Counterparty exists | `COUNTERPARTY.nutritionist = 'nutritionist'` (`src/farmbench/engine/reputation.ts:31`), pre-seeded by `createReputationState` (`:518-526`) | Pass | source-verified |
| Persisted and updated | Booking `+1`, reply `+1` or `-1` (seek_second_opinion), cancel `-1` (`consultation.ts:548-580`, `765-786`, `1631-1639`); clamped 0..100 (`reputation.ts:76-79`, `528-535`) | Pass | source-verified |
| Read | `nutritionistConsultStanding` publishes score/band/price/terms (`consultation.ts:1657-1668`), read by status (`registry/consultation.ts:252`) | Pass | source-verified |
| Economically effective | The nutritionist fee, reply confidence and terms never use the standing (NUT-M6); only the vet's is applied (`consultation.ts:464-474`, `601-603`) | Gap | source-verified |
| Reliability applied | `skill = 0.82 * briefQuality`, `-0.10` bias, ±0.1 noise, capped ≤ 0.82 (`:621-631`); same constants drive the suggestion index (`:635-641`) | Pass | source-verified |
| Conflict durable and observable | Stored at booking from `SPECIALISTS` (`:518`), invariant-checked (`invariants-extra.ts:1598`), written to `conflictNoted` at reply (`:705`), shown in status/alerts (`registry/consultation.ts:265-266`, `consultation.ts:1492`) | Pass | source-verified |
| Stream reflects accuracy | The draw is on the isolated `consult.reliability` stream (`src/farmbench/core/rng.ts:82`; `consultation.ts:614-620`); the stream carries no accuracy value itself - accuracy enters through the confidence formula | Pass | source-verified |
| Second-opinion path | `resolveSecondOpinion` exists for every specialist topic (`SECOND_OPINION_TOPICS.nutritionist = 'nutrition'`, `:1068-1077`), but always clears for free (NUT-M3) and can lock out (NUT-M4) | Partial | source-verified |

## Full trace

1. Reputation records are pre-seeded for every `COUNTERPARTY` value, including the
   nutritionist, so the first read is neutral 50 rather than undefined.
2. The consultation moves the score at booking, reply and cancel; the score is persisted in
   `state.reputation.counterparties` and survives snapshots.
3. The only consumer outside the consultation module is the status readout. No price,
   confidence, availability or gate reads it, so the standing has no consequence beyond
   display.
4. The conflict is engine-owned: the caller cannot set or clear it, and the invariant
   rejects a forged value.
5. The reliability draw is isolated by stream name; a change to another subsystem's
   draws cannot perturb it.

## Findings

- **NUT-M6** (Medium): standing is write-only.
- **NUT-M3** (Medium): the second opinion always clears.
- **NUT-M4** (Medium): a failed second opinion permanently locks the consult.
- **NUT-L5** (Low): the invariant does not validate the `secondOpinion` shape.

## Stage result

**Partial.** Standing is persisted, updated and observable, and the accuracy/bias model is
consistently applied; the standing is economically inert and the verification path is
either a formality or a trap.
