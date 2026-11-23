# Stage 5 — Tool exposure

The agent must be able to reach storage, drying and sale tools through the public dispatcher before and after a sale. Exposure is healthy: the registry and the fallback schemas publish the full argument surface, and a seed-1 probe confirmed the tools are present with the expected phase gating. The remaining friction is discoverability — no opportunity advertises the drying/aged-sale path, and `sell_spot` is evening-only — not reachability.

## What works

- The sale and storage tools are registered in their domain groups: `manage_storage`, `store_root_crop` in `storageToolEntries` (`tools/registry/storage.ts:235, ...`), `sell_spot` in `marketsToolEntries` (`tools/registry/markets.ts:160`), `settle_elevator` in `logisticsToolEntries`, `get_inventory` in `observeToolEntries` (`tools/registry/observe.ts:333`). [[lat.md/tool-catalog#Observation and memory]] [[lat.md/tool-catalog#Markets and logistics]]
- Fallback schemas expose the real arguments a native tool-caller needs: `input-schema-fallbacks.json` publishes `manage_storage` (`action`, `lotId`, `targetMoisturePct`, `bushels`, `moisturePct`, `structureId`, `airTemperatureC`, `airflowHours`, …), `store_root_crop` (`lotId`, `structureId`, `crop_id`), `sell_spot` (`crop`, `quantity`, `lotId`, `priceCents`, `scheduleHaul`), `settle_elevator` (`lotId`, `quantityBu`, `priceCentsPerBu`, `inspect`). [[lat.md/tool-domains#Schema fallbacks]]
- The seed-1 probe confirmed real dispatcher exposure: 395 tools; `manage_storage`, `get_inventory`, `settle_elevator`, `store_root_crop` available in morning; `sell_spot` present but phase-gated to evening (`phase: 'E'` in `markets.ts:163`). `get_observation`, `end_phase`, `end_day`, `advance_one_day` are the phase-control tools (`advance_phase` is not a tool).
- Work-order binding and dry-run plumbing are generic and already apply to these domains: `listTools`/`toolsForPhase` and `maybeActivateCropWorkOrder` annotate queued work with `enablingTool: 'activate_work_order'` ([[lat.md/tool-domains#Work-order tools]]), so an agent can schedule hauling/drying capacity rather than silently paying for an order that never runs.

## What is broken or missing for an AI agent

- **No opportunity or alert advertises the stored-grain sale.** The `storage` opportunity points only at `store_root_crop` and has relevance 0 (`profit-opportunities.ts:59-64,520-521`), so it is filtered out of the top-eight observation slice (`observe.ts:1215-1216`); a seed-1 probe confirmed it is absent from the eight published opportunities. There is no `dry_grain`, `sell_aged_lot` or `settle_elevator` opportunity, so an agent relying on `buildObservation` never learns that its stored grain can be reconditioned or sold for a grade premium.
- **Phase gating is a soft blocker.** `sell_spot` is evening-only while `manage_storage` is morning/afternoon/evening; an agent that batches actions in one phase will get a phase rejection on the sale and must re-plan around the clock ([[lat.md/simulation#Phase clock]]).
- **`get_inventory` is undifferentiated.** It returns raw lots without a "sale-ready"/"aged"/"wet" classification, so the agent must itself filter `grade`, `moisturePct` and `storageQuality` to decide whether to dry or sell (Stage 1).
- Feasibility guidance is buried in rejection data: severe moisture returns `ELEVATOR_REJECTED` with an `enablingTool` (`markets.ts:352-374`) only after the agent has already attempted the sale; it is not proactively surfaced.

## How to fix

- Add `dry_and_sell_grain` / `settle_aged_lot` opportunities with relevance tied to graded `bu` lots, and raise `storage` relevance above the top-eight cutoff (`profit-opportunities.ts`, `observe.ts:1215-1216`).
- Surface sale-readiness flags in `get_inventory` data (`saleReady`, `needsDrying`, `agedDays`, `gradeDiscountCents`) computed from the same engine helpers as settlement.
- Document the phase map (`manage_storage` M/A/E, `sell_spot` E) in the tool descriptions and [[lat.md/tool-catalog]], and include `enablingTool` plus the next valid phase in phase-rejection data.

## Evidence

Source-verified: `tools/registry/storage.ts:235,425-660`; `tools/registry/markets.ts:160-194,352-374`; `tools/registry/observe.ts:333-356`; `input-schema-fallbacks.json` (parsed keys for the five tools); `profit-opportunities.ts:59-64,520-521`; `observe.ts:1215-1216`; `tick.ts:18-35`. Probe: seed-1, 395 tools, exposure booleans as stated above; `sell_spot` confirmed absent in morning; see folder README.
