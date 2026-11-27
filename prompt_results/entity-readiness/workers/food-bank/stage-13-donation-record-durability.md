# Stage 13 — Donation record durability across ticks

A donation produces no persisted non-cash record at all — only a standing/reputation delta. The 3.1 km south placement is real and durable; the claimed second-standing-gain rejection does not exist.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Persisted non-cash donation record | source-verified | No `donation`/`donated` field in `engine/state/*`, `scoring.ts`, `ledger.ts`, `observe.ts`, `observe-views.ts`; `donate` data payload only echoes args (`tools/registry/community.ts:609-619`, `:654-664`) | **Fail** |
| Record survives next tick and year boundary | source-verified | No record to survive; standing timestamps are persisted (`community.ts:315-319`, `reputation.ts:134-140`) | Partial |
| `get_community` reflects standing gain | source-verified | `communityReport` (`community.ts:263-297`), `get_community` (`tools/registry/community.ts:139-150`), band `community.ts:88-95` | Pass |
| `assertStateInvariants` rejects a second standing gain for the same transfer | source-verified | `assertCommunity` (`invariants-community.ts:8-57`) validates bounds/uniqueness only; no transfer id; dispatcher dedup keyed on args+phase+day (`dispatcher.ts:774-793`) | **Fail** (FB-04) |
| Donation record never appears as `buildSettlementTicket` receivable | source-verified | No posting and no ticket call in `donate`; `buildSettlementTicket` callers `elevator.ts:271/1036`, `logistics.ts:561` | Pass |
| 3.1 km south placement real and nearby | committed-artifact + source-verified | `neighbours.json:62-71` (`distance_km:3.1`, `bearing:"south"`); `createNeighbourState` (`community.ts:140-170`); `communityReport` includes distance/bearing (`community.ts:284-295`) | Pass |

## Full operational trace

- **Public tool / action + exact schema.** `donate` (`tools/registry/community.ts:547-667`), `get_community` (`:139-150`), `get_reputation` (`:99-135`).
- **Registration / availability predicate.** `communityToolEntries` (`:95`) → `TOOL_REGISTRY` (`registry.ts:182`); uniqueness `:432-441`; no donation-specific predicate.
- **Handler.** `donate` updates standing/reputation and inventory; no receipt id, no transfer key, no notice.
- **Engine mutation.** `adjustNeighbourStanding` (`community.ts:300-323`) writes `lastInteractionYearIndex`/`lastInteractionDay`; `adjustReputation` (`reputation.ts:119-151`) writes score/timestamps/reason.
- **Scheduler / Night caller.** `communityComplaintsNight` (`finance/lifecycle-night.ts:17-22`) may dock standing at Night; no donation record is read or carried.
- **Persisted state + invariants.** Neighbour and reputation seams validated by `assertCommunity`/`assertReputation` (`invariants-community.ts:8-92`) via `assertStateInvariants` (`invariants.ts:89`, `:130-131`); snapshots persisted by `persistence/snapshot-storage.ts`; no donation record to validate.
- **Observation / alert.** `get_community` shows standing gain; `communityAlerts` (`community.ts:974-1005`) only for complaints; `observe-views.ts:1075-1081` omits kind/name and any donation count.
- **Ledger / NAV settlement.** No ledger posting; standing NAV bucket credited (FB-03).
- **Exact source symbols / evidence class.** All **source-verified** except the placement row, which is **committed-artifact** + source-verified.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | FB-02 |
| Reachable | Pass | Standing reads available |
| Executed | Pass | Standing gain applied |
| Effective | Partial | Gain real, but no transfer record |
| Observable + recoverable | **Fail** | No receipt/record, no duplicate rejection |
| Settled + durable | Partial | Standing durable; record absent |
| Repeatable + economical | **Fail** | Replay by arg variation (FB-04) |

Findings: **FB-03 (High)**, **FB-04 (Medium)**, **FB-07 (Low)**.
