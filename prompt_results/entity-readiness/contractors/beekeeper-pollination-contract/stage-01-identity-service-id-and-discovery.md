# Stage 1: Identity, service ID and discovery — Beekeeper pollination contract

**Stage verdict: Fully functional.** Identity is a contract counterparty, not a specialist provider.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `manage_bees` actions offers/accept_contract/inspect_contracts; schema admits offerId, fieldId, positive-integer hiveCount. |
| Registration and availability predicate | Provider-visible registry entry; neighbour apiary is not a bookable specialist. |
| Handler and validation/normalization | Offers computed from neighbour state; accept validates offer/window/capacity. |
| Engine mutation | Contract + apiary-seam write, no fee at accept (H-1). |
| Scheduler / Night caller | `systems.ts:196` drives `createApiarySystem` each tick. |
| Persisted state + invariants | `apiaryContracts`/`apiarySeams`; `assertApiaryContracts` at `invariants.ts:152`. |
| Observation / alert / deadline | `buildObservation` publishes offers/contracts; settlementRisk on contract. |
| Ledger / NAV settlement | Fee posts only at Night settlement. |
| Exact source symbols | registry-apiary-contracts.ts; bees.ts#createApiarySystem:854 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

H-1.

## Scope note

Pollination contract and apiary/field colony placement only; honey production, other contractors and general crop marketing are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
