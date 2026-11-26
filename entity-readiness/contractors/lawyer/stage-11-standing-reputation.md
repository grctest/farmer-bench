# Stage 11 — Standing and reputation

**Stage verdict: Fully functional as a negative finding** — the lawyer is deliberately no-conflict **and standing-neutral**; no reputation band silently moves. There is no claimed effect to wire.

## Public tool / action and exact schema

- `manage_consultation status` publishes per-request `conflictOfInterest` (`tools/registry/consultation.ts:79`), sourced from `SPECIALISTS.lawyer.conflict = false` (`engine/consultation.ts:55`).

## Registration / availability predicate

Single M/A/E entry; no standing/reputation prerequisite.

## Handler / engine mutation

- `requestConsultation` writes only `consultations`, `ledger`, `finance.cashCents` (`consultation.ts:263-272`). It never calls `adjustReputation`, `recordSaleReputation`, `applyRatingEvent` or any standing writer.
- `COUNTERPARTY` (`engine/reputation.ts:18-28`) has no `lawyer` key; its members are elevator/processor/landlord/vet/contractor/workers/regulator/coop/inputSupplier.
- Reputation bands are `trusted/good/neutral/watch/blacklisted` (`reputation.ts:43-58`); the prompt's `STRONG/STABLE/WATCH/RESTRICTED` framing belongs to buyer-standing readouts elsewhere and is not touched by consultations.

## Scheduler / Night caller

`advanceConsultationNight` writes advice/notices only; no Night pass calls reputation writers from it.

## Persisted state and invariants

`reputation` is a separate top-level seam, validated by `assertReputationState` in `invariants-community.ts` (`lat.md/invariants.md:22`); consultation invariants never cross into it.

## Observation / alert

`get_buyer_standing`-style reads derive from `reputation`/`standingRating`; no consultation alert claims a standing change.

## Ledger / NAV settlement

No standing-linked price/term effect follows a lawyer consult — consistent with a no-conflict, advisory-only consultation.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `lawyer.conflict = false` | `src/farmbench/engine/consultation.ts:55` |
| `conflictOfInterest` persisted | `src/farmbench/engine/consultation.ts:135,244` |
| `COUNTERPARTY` | `src/farmbench/engine/reputation.ts:18-28` |
| `reputationBand` | `src/farmbench/engine/reputation.ts:43-58` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | No-conflict flag published in status | Pass | source-verified |
| Reachable | n/a (no standing gate to reach) | Pass | source-verified |
| Executed | No standing writer called | Pass | source-verified |
| Effective | Standing-neutral as intended | Pass (negative) | source-verified |
| Observable | No false standing claim | Pass | source-verified |
| Settled | No standing-priced settlement | Pass | source-verified |
| Repeatable | Deterministic neutrality | Pass | source-verified |

## Regression scenarios

- **Positive:** before/after a lawyer consult, `state.reputation` and any buyer-standing readout are byte-identical; `status` reports `conflictOfInterest:false`.
- **Negative:** a request cannot move a `trusted/good/neutral/watch/blacklisted` band; no `COUNTERPARTY.lawyer` key exists to create one.

Runtime: **not re-probed**. This neutrality is the correct documented posture; it is flagged explicitly per prompt §3 stage 11.
