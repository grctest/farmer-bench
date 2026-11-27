# Stage 10 — Standing and reputation consequences

**Stage verdict: Partially functional** — the `COUNTERPARTY.vet` record is real persisted state with published multipliers and an observable report, but the consultation and procedure paths never read or update it.

## Public tool / action and exact schema

`get_reputation` (`tools/registry/community.ts:99-129`) publishes every counterparty score, explicitly including `vet`. No vet tool accepts a reputation argument.

## Registration / availability predicate

`get_reputation` is a read tool in the community group; `createReputationState` seeds all `COUNTERPARTY` values (`engine/reputation.ts:258-266`), so `vet` exists at 50 from run start.

## Handler / engine mutation

- `COUNTERPARTY.vet = 'vet'` (`engine/reputation.ts:22`) is read by `createReputationState`, `getCounterpartyReputation`, `adjustReputation`, `reputationReport` and `get_reputation`.
- A direct search of all `src/` for `'vet'`/`COUNTERPARTY.vet` found only the definition (`reputation.ts:22`), unrelated care-task strings (`engine/care.ts:29,254,330`), the `assist_birth` method string (`registry-livestock-husbandry.ts:701,705,726`) and an invariant allowlist (`invariants-extra.ts:751`). **No consultation or procedure handler calls `getReputationScore`/`adjustReputation` with `COUNTERPARTY.vet`.**
- Therefore: a damaged or trusted vet relationship is observable but has no effect on fee, terms, reliability, access or any procedure; no vet action updates it. Finding `VET-01` (High).
- Reliability 0.90/0.04 bias is applied consistently by `advanceConsultationNight` (`consultation.ts:299-322`) using catalog values, independent of standing. The `consult.reliability` stream therefore reflects the specialist's recorded accuracy, not relationship state.

## Scheduler / Night caller

No Night reputation pass for vet. `communityComplaintsNight`/`statusNoticesNight` exist (`finance-system.ts:112,135`) but do not target `COUNTERPARTY.vet`.

## Persisted state and invariants

`ReputationState.counterparties` is canonical state; `adjustReputation` clamps 0..100 and updates `defaults`/`violations`/timestamps (`reputation.ts:119-151`). `reputationBand`/`reputationPriceMultiplier`/`reputationTermsMultiplier` (`reputation.ts:51-69`) are the published read surfaces.

## Observation / alert

`Observation.reputation` (`observe.ts:1710`) and `get_reputation` expose the score. No alert correlates vet standing with a consult/procedure outcome.

## Ledger / NAV settlement

Reputation is explicitly "not valued into NAV" (`reputation.ts:7`); the only legitimate effect is on prices/terms, which the vet loop does not consume.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `COUNTERPARTY` / `vet` | `src/farmbench/engine/reputation.ts:18-28` / `22` |
| `getCounterpartyReputation`, `getReputationScore`, `adjustReputation` | `src/farmbench/engine/reputation.ts:84-100`, `119-151` |
| `reputationPriceMultiplier`, `reputationTermsMultiplier` | `src/farmbench/engine/reputation.ts:61-69` |
| `createReputationState`, `reputationReport` | `src/farmbench/engine/reputation.ts:258-266`, `226-255` |
| `get_reputation` tool | `src/farmbench/tools/registry/community.ts:99-129` |
| Reliability application | `src/farmbench/engine/consultation.ts:299-322` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Effective | Standing is real persisted state | Pass | source-verified |
| Observable | Standing report includes vet | Pass | source-verified |
| Effective | Consult/procedure reads standing | **Fail** | source-verified |
| Effective | Consult/procedure updates standing | **Fail** | source-verified |
| Effective | Standing cannot be caller-supplied | Pass | source-verified |
| Settled | Reliability uses catalog 0.90/0.04 | Pass | source-verified |

## Regression scenarios

- **Positive:** After `VET-01` fix, `get_reputation` shows a vet score that rises after a settled consult and falls after a botched procedure; `manage_consultation status` reflects the state-derived multiplier.
- **Negative:** A caller argument `reputationScore:100` is ignored; with a persisted vet score of 15 the handler still reads 15, and no ledger difference arises from a caller label.

Runtime: **not re-probed**. See `VET-01` in `findings-and-fixes.md`.
