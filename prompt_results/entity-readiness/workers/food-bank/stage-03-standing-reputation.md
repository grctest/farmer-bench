# Stage 3 — Standing as the gating credential, and reputation

Standing is real, bounded and observable, and donations move it; but `COUNTERPARTY` has no food-bank key, the food-bank-specific key is created lazily, and acceptance is not gated on standing.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `COUNTERPARTY` exposes a food-bank key | source-verified | `src/farmbench/engine/reputation.ts:18-28` — keys `elevator, processor, landlord, vet, contractor, workers, regulator, coop, input_supplier`; no `food_bank` | **Fail** |
| `get_reputation` exposes the relevant neighbour key | source-verified | `tools/registry/community.ts:99-135` (arbitrary id); `engine/community.ts:439-441` (`neighbourReputationKey` → `neighbour:neighbour-foodbank`); `engine/reputation.ts:84-92` (neutral default for unseen); `:226-255` (`reputationReport`) | Partial — key appears only after a donation writes it |
| `adjustNeighbourStanding` bounded persisted delta | source-verified | `src/farmbench/engine/community.ts:300-323` (`clampStanding` at `:443-450`, bounds 0..100 at `:69-72`, writes `lastInteractionYearIndex`/`Day`) | Pass |
| `adjustReputation` bounded persisted delta | source-verified | `src/farmbench/engine/reputation.ts:119-151`, clamp `:268-275`, bounds 0..100 at `:37-40`; invariant `invariants-community.ts:60-92` | Pass |
| Repeated donations measurably raise standing within band | source-verified | `tools/registry/community.ts:603-616` (+8 product, +8 reputation); `:647-661` (cash gain 2..12); band `community.ts:88-95`; dispatcher idempotency `dispatcher.ts:774-793` keyed on args+phase+day | Partial — bounded, but arg variation replays gain (FB-04) |
| Caller cannot inject standing arbitrarily | source-verified | No `standing`/`delta` arg is read by `donate`; deltas are hardcoded (`community.ts:606`, `:647`); dispatcher validates args (`tool-validation.ts:39-71`) | Pass |
| Standing changes observable and persist across ticks | source-verified | `get_community` (`community.ts:139-150`); `get_reputation` (`:99-135`); `communityReport` (`engine/community.ts:263-297`); Night decay `applyCommunityComplaintEvents` (`community.ts:875-971`, `finance/lifecycle-night.ts:17-22`) | Pass |

## Full operational trace

- **Public tool / action + exact schema.** `get_reputation` with `counterpartyId|counterparty_id|id` (`tools/registry/community.ts:99-135`); `get_community` (`:139-150`); `donate` (`:547-667`) as the standing writer. Exported schemas: generated closed fallback missing `neighbourId` (FB-02).
- **Registration / availability predicate.** All three are in `communityToolEntries` (`:95`); reads phase `*`, `donate` phase `M/A/E`; no `available` predicate; single registration and duplicate assertion at `tools/registry.ts:182`, `:432-441`.
- **Handler.** `adjustNeighbourStanding` (`engine/community.ts:300-323`) and `adjustReputation` (`engine/reputation.ts:119-151`) are called from `donate` (`tools/registry/community.ts:603-616`, `:648-661`) and from `trade_with_neighbour` (`:399`, `:466`), `share_equipment` (`:531`), complaint tools (`:704-710`, `:904-909`).
- **Engine mutation.** Bounded neighbour `standing` with interaction timestamps; reputation record under `neighbour:<id>` with score/defaults/violations/lastReason/timestamps.
- **Scheduler / Night caller.** Night complaints can dock standing (`finance-system.ts:112` via `lifecycle-night.ts:17-22`); no Night process grants standing for donations, so gains only occur inside the invoking tool call.
- **Persisted state + invariants.** `assertCommunity` (`invariants-community.ts:8-57`) and `assertReputation` (`:60-92`) run from `assertStateInvariants` (`invariants.ts:89`, calls at `:130-131`) and on persisted reads. Safe-integer standing and score enforced.
- **Observation / alert.** `get_community` report includes `band`; `get_reputation` includes `reputationBand`; `communityAlerts` (`community.ts:974-1005`) handles complaints, not donations. No post-donation notice or receipt (FB-04/FB-07).
- **Ledger / NAV settlement.** Standing is not a ledger asset, but `scoring.ts:366-377` sums `(standing-50)*400` for every neighbour into `environmentalQualityBreakdown` (`scoring.ts:311`, total at `:418-434`), added unhaircut to both NAV bases (`:526`, `:587`). This contradicts the tool description "Relationships are not assets and do not affect NAV" (`community.ts:144`) → FB-03.
- **Exact source symbols / evidence class.** All **source-verified**.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | Registry fine; `COUNTERPARTY` lacks food_bank and no `counterpartyKind` classifier exists (FB-06) |
| Reachable | Pass | Standing reads available in all phases |
| Executed | Pass | Bounded deltas applied in-handler |
| Effective | Partial | Standing genuinely moves, but is not an acceptance credential and is NAV-priced |
| Observable + recoverable | Partial | `get_community`/`get_reputation` show it; no donation record or enabling tool |
| Settled + durable | Pass | Bounded persisted integers survive tick/year boundary |
| Repeatable + economical | Partial | Replay by argument variation (FB-04) |

Findings: **FB-03 (High)**, **FB-04 (Medium)**, **FB-06 (Medium)**.
