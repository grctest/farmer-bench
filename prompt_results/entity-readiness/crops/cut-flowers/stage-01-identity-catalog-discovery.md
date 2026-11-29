# Stage 1 — Identity, catalog and discovery — Partially functional

**Verdict: Partially functional.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| `cut_flowers` now resolves — prompt absence premise resolved | catalog/schemas.ts:59,68; catalog/data/crops/cut_flowers.json; catalog/crops.ts#assertFlowerCropContract | source-verified | Exposed | Critical absence finding removed. |
| Name/magnitudes differ from prompt | cut_flowers.json#name/#gdd/#cutting/#yield_ceiling/#base_price | source-verified | Observable | Catalog is authoritative. |
| Seed/plug row and bunch unit | seed-populations.ts:168-172; flower-contract.ts:25,87 | source-verified | Reachable | 45,000 seeds/ac and bunch unit. |

## Complete trace

- **exposed** — Exactly one registry identity; no shadow registration found — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args normalized and validated before handlers — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- CF-02 (Medium): stale prompt identity and resolved absence premise.
