# Stage 1: Identity, role and reachability — flag the missing person ID — Elevator buyer

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Reputation key & named contact | `reputation.ts:18-42` `COUNTERPARTY.elevator='elevator'` and `elevatorStaff='elevator-staff'`; `markets.json:26,101,117,134` `buyer_contact_id='elevator-staff'`; `buyer-standing.ts:31-35` folds contact → elevator score; `advanced-systems.ts:371-377` forces the named contact for buyer profiles. | source-verified | partially fixed |
| Catalog row gap | No catalogue row in `neighbours.json`, `landlords.json` or `competitors.json` gives `elevator-staff` a name/shift; `get_community` (`:357`) exposes neighbours only. The prompt 'no named buyer person ID' premise is still true at catalog level (EL-01). | source-verified | open gap |
| Channel & tools | `spot_elevator` provider-visible in `markets.json`; `get_elevator_slots` registered in `tools/registry/foundation.ts:168`; `counterpartyKind` (`negotiation.ts:31`) classifies the buyer. | source-verified | pass |
| Fixed-seed 365-day dispatcher success | No operator authorization; not re-probed. Committed reference artifacts are dated evidence only. | source-only | not verifiable |

## Complete trace

- **Exposed** — Tool/action and exported schema are registered once in the correct phase/domain and provider-visible.
- **Reachable** — The correct agent reaches the action from the opening state with no forged values or hidden prerequisite.
- **Executed** — Dispatcher validation/normalization routes to the real handler and the engine/scheduler/Night pass runs.
- **Effective** — The persisted production, quality, risk or economic variable changes from engine-derived truth.
- **Observable / recoverable** — Observations, notices and specific rejection codes disclose state, prerequisites and the next enabling tool.
- **Settled / durable** — Ledger/NAV post once and invariants/snapshots survive the next tick, phase and year boundary.
- **Repeatable / economical** — A second cycle works and guard paths fail safely; entity profitability is not inferred from the reference run.

## Gap / agent consequence

A named buyer key exists in reputation/marketing but has no catalogued staff identity; the abstract key is still the only addressable buyer entity.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `EL-01`. No runtime provider or full suite was run.
