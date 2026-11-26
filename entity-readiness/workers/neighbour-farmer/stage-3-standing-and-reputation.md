# Stage 3 — Standing as the gating credential, and reputation

This stage verifies that neighbour standing is a bounded persisted credential, that reputation reflects the relationship, and that no caller can set standing arbitrarily.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| `COUNTERPARTY` includes elevator; neighbour uses a dynamic key | `get_reputation` with `counterpartyId` (schema key present) | order 83, phase `*` | `getCounterpartyReputation(state, id)` falls back to neutral | none | `state.reputation.counterparties` | `reputationReport` sorted list | none | `engine/reputation.ts#COUNTERPARTY:18`, `#getCounterpartyReputation:84`, `engine/community.ts#neighbourReputationKey:439` | source-verified (partial) |
| `adjustNeighbourStanding` is bounded and persisted | invoked by trade, share, donate, file/respond, night complaints | internal helper | `clampStanding(neighbour.standing + Math.round(delta))`, writes `lastInteraction*` | night complaint pass calls it via `recordNeighbourComplaint` | standing integer 0–100 enforced by `invariants-community.ts` | `get_community` band updates | scoring `standingCents` reads persisted standing | `engine/community.ts#adjustNeighbourStanding:300`, `#clampStanding:444`, `engine/scoring.ts:366` | source-verified |
| `counterpartyKind` classifies the farm | no public tool reads neighbour `counterpartyKind` | n/a | negotiation sessions set `counterpartyKind` from `profile.counterparty_kind`; neighbours have no such field | n/a | n/a | n/a | n/a | `engine/negotiation.ts#createNegotiationSession:187`, `engine/state/advanced-systems-state.ts:70` | source-verified (gap) |
| No caller can set standing arbitrarily; changes observable | standing only via integer deltas in engine helpers | n/a | no tool reads a `standing` argument | n/a | clamp + integer invariant | `get_community` | n/a | `tools/registry/community.ts#communityToolEntries:95` | source-verified |

## Full trace

**Public tool/action and exact schema.** `get_reputation` is phase `*`, generated schema exposes `counterpartyId`/`counterparty_id`/`id`, and `invoke` (`community.ts#get_reputation:105`) returns either a single counterparty record (with `band`) or the whole `reputationReport` plus `communityReport`.

**Registration/availability predicate.** `communityToolEntries` order 83, single registration, `providerVisibleTools()` includes it (no `placeholder`), `availableToolsForState` admits it in all phases.

**Handler and engine mutation.** `adjustReputation` (`reputation.ts#adjustReputation:119`) writes a bounded 0–100 `score` under an arbitrary string key. Neighbour tools write `neighbourReputationKey(id)` = `neighbour:<id>` on donate/file/respond, but `trade_with_neighbour` and `share_equipment` only call `adjustNeighbourStanding` and never write reputation. `createReputationState` pre-seeds only `COUNTERPARTY` values (no neighbour keys).

**Scheduler/Night caller.** `applyCommunityComplaintEvents` → `recordNeighbourComplaint` → `adjustNeighbourStanding` runs in the Night finance pass (`finance/lifecycle-night.ts#communityComplaintsNight:17`). Reputation is not advanced at Night except through specific night helpers.

**Persisted state and invariants.** Standing is validated by `invariants-community.ts:38`; reputation score by `reputation.ts#clampScore:269`. The two stores are independent, so trade-driven standing changes are not mirrored into `state.reputation` (NF-11).

**Observation/alert.** `get_reputation` shows neighbour keys only once written; `get_community` always shows standing and band. There is no hidden "friendship" credential — the only relationship variable is the integer standing plus a parallel reputation score.

**Ledger/NAV settlement.** Standing itself posts nothing. Scoring includes a signed neighbour-standing conduct adjustment (`scoring.ts#standingCents:366`), so standing is economically material without being an asset.

**Caller control.** No tool argument is named `standing`; the highest caller lever is `file_complaint.magnitude` (NF-09) and `share_equipment.feeCents` (NF-01), neither of which sets standing directly. `adjustNeighbourStanding` itself is bounded and rounds deltas, so arbitrary direct assignment is not possible through the public surface.

## Stage verdict

**Partially functional.** Standing is a bounded persisted credential with no direct setter and is observable through `get_community`. Reputation exists but is a separate lazily-created score on `neighbour:<id>` keys; `COUNTERPARTY` does not enumerate neighbours (NF-11), and `counterpartyKind` does not classify neighbours (it is a negotiation-session field only). No hidden friendship credential exists — which satisfies the working-relationship boundary.

Gates: Exposed pass; Reachable pass; Executed pass; Effective pass (standing bounds); Observable partial (NF-11); Settled pass; Repeatable not probed.
