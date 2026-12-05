# Stage 1 — Orientation

Gate verdict: **Partially functional** (source-verified). Disease/quarantine/standstill/certificate/withdrawal reads are consistent where tools exist; next-action naming is good for sale blocks, absent for a merely-diseased herd with no tool call in flight.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_herd_status` phase `*` | foundation entries (`tools/registry/foundation.ts:135`) | paged herd reader incl. `bcsTrend` (`:440`), disease/quarantine fields | none | tick writes disease | `herd.disease`, treatments, movements | herd rows capped 25/call | NAV via livestock lines | `foundation.ts:1006 get_herd_status` | source-verified | Exposed/Observable |
| `get_livestock_movements` `*` | foundation (`:143`) | movement reader | none | appends from buy/sale/death/predation | `herd.movements` (cap 256+earliest purchase) | paged rows | none | `foundation.ts:1052`; `engine/livestock-movements.ts:124 appendHerdMovement` | source-verified | Observable |
| `manage_livestock action=inspect` M/A/E | `livestockToolEntries` (`tools/livestock/livestock.ts`) layered dispatch | core handler pre-lookup (`tool-plumbing` lat) | none (read) | — | herd | inspect payload | none | `tools/livestock/registry-livestock.ts#manageLivestock` | source-verified | Reachable (livestock domain) |
| `action=standstill_status|standstill` M/A/E | same, followups table `:1408-1409` | `standstillFollowup` → `standstillStatus(herd)` | none | `advanceHerdDisease` decrements | `herd.disease{pathogen,severity,daysRemaining,quarantined}` | `{active,pathogen,daysRemaining,reportable,movementBlocked,radius?}` | none | `registry-livestock-followups.ts:504-516`; `engine/livestock-reportable.ts:285-309` | source-verified | Observable |

## Trace

- Availability: livestock mutation tools hidden until `hasDomain(state,'livestock')` (`tools/registry.ts:732-764 LIVESTOCK_ONLY_TOOLS` includes `sell_product/send_to_processing` etc.; `manage_livestock` itself is domain-gated by its entry `available`/prerequisite in livestock registry — verified existence, exact predicate in `livestock.ts` entries). Reads `get_*` are phase `*`.
- Consistency: `herdQuarantined` = `disease.quarantined===true` (`engine/livestock-disease.ts:183`); sale gate additionally checks arrival standstill, `quarantineUntilDay`, material-vector episodes, zones, withdrawal, deadstock, certificate, maturity in fixed order (`engine/livestock-sale-gate.ts:405-696`). `standstillStatus` reports only `disease`-based standstill — an arrival-standstill-blocked herd reads `active:false` here while sale gate says `STANDSTILL_BLOCK` daysRemaining>0. **Orientation gap (Low):** the two standstill concepts share a code but not a readout.
- Withdrawal read: `withdrawalTicksRemaining` (`livestock-health.ts:173-181`) surfaces via gate failures and inspect-adjacent payloads; no standalone withdrawal tool in scope.
- Alerts: `buildObservation`/`herdDecisionProjection` (stage 5/2) publish sale-block projections; infection notices `HERD_INFECTION` from tick (`livestock-tick.ts:1122-1134`).

## Gate assessment

Exposed ✓, Reachable ✓, Observable ~ (arrival vs disease standstill split; no certificate expiry — certificates do not expire in `certificateForHerd`, so "stale certificate" state does not exist).
