# Stage 5 — Pricing, rate curves and reputation

**Stage verdict: Partially functional** — price, fee charge and the 0.90/0.04 reliability model are state-derived and bounded, but the advertised `COUNTERPARTY.vet` standing is not consulted by either the consult or the procedure path (finding `VET-01`, High).

## Public tool / action and exact schema

`manage_consultation action=request`; no price/accuracy/reputation argument is accepted, so caller economics cannot override the published model.

## Registration / availability predicate

As stage 1. Reputation is published read-only by `get_reputation` (`tools/registry/community.ts:99-129`, description explicitly lists `vet`) and in `Observation.reputation` (`observe.ts:1710`).

## Handler / engine mutation

- Fee fixed by `SPECIALISTS.vet.costCents = 25_000` (`engine/consultation.ts:19`) and read directly in the handler (`:223`, `:238`, `:254`); no caller value is used.
- `briefQuality = clamp(0.6 + trimmed.length/200, 0.5, 1)` at `consultation.ts:232`. It multiplies accuracy in `advanceConsultationNight`: `skill = specialist.accuracy * request.briefQuality` (`:307`), `confidence = clamp(round((skill - bias + (draw-0.5)*0.2)*1000)/1000, 0.3, 1)` (`:308-315`), with `accuracy = 0.9`, `bias = 0.04` (`:21-22`). No brief length can create cash or push confidence above 1.
- `conflict = false` for vet (`:23`), so low confidence yields `seek_second_opinion` (`:319-322`).
- `COUNTERPARTY.vet` is a published key (`engine/reputation.ts:18-28`, line 22) and is seeded by `createReputationState` (`:258-266`). **`getCounterpartyReputation`/`getReputationScore`/`adjustReputation` are never called with `COUNTERPARTY.vet` anywhere in `src/`** (direct search of all `'vet'`/`COUNTERPARTY.vet` occurrences returned only the definition and unrelated care-task strings). Consult and procedures neither read nor update the standing.

## Scheduler / Night caller

Reputation has no Night caller for vet; reliability is applied in `advanceConsultationNight` via `finance-system.ts:139`.

## Persisted state and invariants

`ReputationState.counterparties['vet']` persists in canonical state; `assertConsultationState` bounds `briefQuality`/`confidence` via record validation (`invariants-extra.ts:1031-1036`); `reputationBand`/`reputationPriceMultiplier` (`reputation.ts:51-64`) are available but unused by vet.

## Observation / alert

`manage_consultation status` returns `confidence`, `suggestion`, `conflictOfInterest` (`tools/registry/consultation.ts:70-80`) but **not** `briefQuality` or budget usage — finding `VET-02`. `get_reputation` exposes the vet score.

## Ledger / NAV settlement

Exactly one 25,000¢ `professional_fees` debit (`consultation.ts:246-262`). Reputation is explicitly not valued into NAV (`reputation.ts:7`); it only changes prices/terms for counterparties that use it — vet does not.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `SPECIALISTS.vet` | `src/farmbench/engine/consultation.ts:17-24` |
| `briefQuality` / `skill` / `confidence` | `src/farmbench/engine/consultation.ts:232` / `307` / `308-315` |
| `COUNTERPARTY.vet` | `src/farmbench/engine/reputation.ts:18-28` |
| `getCounterpartyReputation`, `adjustReputation` | `src/farmbench/engine/reputation.ts:84-92`, `119-151` |
| `get_reputation` tool | `src/farmbench/tools/registry/community.ts:99-129` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Effective | Fee fixed in catalog, charged once | Pass | source-verified |
| Effective | Accuracy/bias/briefQuality bounded, not caller-controlled | Pass | source-verified |
| Effective | `COUNTERPARTY.vet` read by consult/procedures | **Fail** | source-verified |
| Observable | Standing visible in `get_reputation` | Pass | source-verified |
| Settled | No cash creation from brief length | Pass | source-verified |
| Repeatable | Standing updated on settled consult/procedure | **Fail** | source-verified |

## Regression scenarios

- **Positive:** After `VET-01` fix, a settled vet consult reads score 15 from persisted `reputation.counterparties.vet`, applies the published price/terms multiplier, and increments the standing on settlement; a second run with score 85 observes different terms.
- **Negative:** A caller-supplied `reputation`/`standing` argument is ignored; two runs differing only in that argument produce identical state hashes.

Runtime: **not re-probed**. See `VET-01`, `VET-02` in `findings-and-fixes.md`.
