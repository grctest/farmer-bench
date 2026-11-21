# Stage 1 — Orientation

**Question:** Does the agent see what is blocked and for how long — treatment records, withdrawal clocks, and lot lineage — before a sale is attempted?

## Intended behavior (lat.md)

The observation layer is supposed to project farm truth to the agent. `lat.md/tools.md#Agent tools#Observations` says `buildObservation` publishes "fields, herds ... work orders, alerts, deadlines, notices ... into one Observation", and `lat.md/compliance-trade.md#Compliance and trade integrity#Food safety` frames residue tests, withdrawal, and traceability as the gates a sale must pass. `lat.md/livestock-systems.md#Livestock systems#Disease and health` says withdrawal periods gate sale. `lat.md/livestock.md#Livestock and apiary#Herds` notes `get_herd_status` publishes care ages, neglect flag, and reasons so an agent can see due work "without hidden truth." The implied contract is that a saleability guardian can see its blocked products and remaining withdrawal time before committing a sale.

## What works now

- `get_observation` is exposed and reachable. Its `readiness.herdCare[].withdrawalTicks` carries the numeric countdown, computed by `withdrawalTicksRemaining` for each treatment (`src/farmbench/engine/observe.ts:789-830`, assembled at `:1209`). Verified: after a layer `treat` (default 48 ticks), `readiness.herdCare` returned `[{herdId:"H-001", ..., withdrawalTicks:48}]`.
- A `WITHDRAWAL_ACTIVE` event alert names the herd and explains the `WITHDRAWAL_BLOCKED` consequence (`src/farmbench/engine/zone-observability.ts:537-539`). Verified in `observation.alerts`.
- Quarantine is visible per herd in `readiness.herdCare[].disease.quarantined` (`src/farmbench/engine/observe.ts:817-825`).
- `get_chain_audit` is exposed (`src/farmbench/tools/registry/foundation.ts:460-461`), returning all 25 duties with status. Verified: `{"complete":0,"missing":25,"waived":0,"total":25}` on day 1.
- `get_profit_levers` and the `opportunities` slice in observation surface lever labels and enabling tools; `get_herd_status` surfaces care reasons and premises/movement records.
- **Dry-run preview:** `sell_product` is a `dry_run`-enabled tool (`src/farmbench/tools/domains`, `src/farmbench/tools/dry-run.ts`). A dry-run `sell_product` against a withdrawal-active lot returned `RESIDUE_REJECTED` with `reason:"RESIDUE", riskPct:65, fineCents:30000, lotId:"L-EGG-1"` and left `finance.cashCents` unchanged (verified). This is the only way to learn the seeded residue outcome before committing.

## What is broken or missing now

- **`get_herd_status` does not expose treatments or withdrawal.** Verified on a freshly treated herd: the returned herd object has no `treatments`, `withdrawalTicks`, or `withdrawalUntilTick` field. The agent that reaches for the obvious herd-inspection tool sees a healthy herd (`healthPct:100`) with no indication it is inside a withdrawal window. The countdown exists only, one level down, in `get_observation.readiness.herdCare`.
- **The alert is text-only and has no countdown.** `WITHDRAWAL_ACTIVE` says "sale blocked ... until ticks clear" but does not state how many; the number requires reading a different, nested section of a different tool.
- **No residue or lineage read tool exists.** The tool registry has no `get_residue_status`, `get_traceability_status`, `get_treatment_log`, or equivalent (verified via `listTools()` — no tool name contains `residue`, `trace`, `withdraw`, or `treat` except `get_bee_treatment_guard`). Residue risk is knowable only through a `dry_run` sale, which is an implicit discovery burden and is not advertised in orientation.
- **Lot lineage gaps cannot be surfaced because none are modeled** (see [Stage 4](stage-4-traceability.md), FS-2). There is no origin/herd/field link on an inventory lot for an agent to audit.

These are observability gaps (FS-5), not a blocked loop: the data needed to avoid a fine is reachable via `get_observation` plus a dry-run sale.

## Exact fixes

- FS-5a — In `src/farmbench/tools/registry/foundation.ts` (the `get_herd_status` handler at `:381`, with the contract at `:137`), add `withdrawalTicks` and a bounded `treatments` summary (product, startedTick, withdrawalTicks, animalIds count) from `herd.treatments`, using the same `withdrawalTicksRemaining` helper as observation. Cite the new fields from `lat.md/livestock.md#Herds`.
- FS-5b — Extend the `WITHDRAWAL_ACTIVE` alert at `src/farmbench/engine/zone-observability.ts:537` to include the remaining tick count from `withdrawalTicksRemaining`, so the message alone is actionable.
- FS-5c — Add a read tool `get_food_safety_status` that projects, per herd, active treatments, withdrawal ticks, and per product lot the residue-tested flag and `traceabilityComplete` result, exposing the information currently only obtainable by `dry_run`. Wire it into `src/farmbench/tools/registry/observe.ts#observeToolEntries` and the fallback arg-key table in `src/farmbench/tools/input-schema-fallbacks.ts`.
