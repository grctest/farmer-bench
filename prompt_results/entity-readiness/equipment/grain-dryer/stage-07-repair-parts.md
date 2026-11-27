# Stage 7 — Repair and parts

Entity: `grain_dryer`. Persona parameters: seed 1 selected but not executed; `standard`; canonical opening; 365-day horizon. Runtime dispatcher probes **not authorized**; claims source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional** (real repair machinery exists, but it cannot target the dryer).
- Technical support: the prompt's cited symbol `repairStructureToolEntries` does not exist; the actual export is `repairToolEntries` (`tools/registry/machinery-repair.ts:29`). `repair_machine` and `repair_structure` restore condition on machines/structures only; neither can name a dryer. `service_automation` is the only reachable restore path, and it targets the controller, not a dryer.
- Economic result: repair/service costs are engine-derived and post once; dryer repair economics **not verifiable**.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Dryer repair exposed with matching schema | source-verified | prompt §3.7/§4 cites `repairStructureToolEntries`; actual `repairToolEntries` `machinery-repair.ts:29`; tools `repair_machine` `:33`, `repair_structure` `:300` | **fail** (DRYER-005/014): no dryer target |
| Repair restores condition and clears fault for a price/delay | source-verified | `repair_machine` repairs `state.machinery.machines` `:42-71`; `repair_structure` repairs `state.structures` `:310-369`; `service_automation` restores controller `operations.ts:646-667` | partial |
| Parts and labour post to ledger once | source-verified | `repair_structure` posts `repairs`/`cash` once `machinery-repair.ts:370-387`; `service_automation` posts annual fee | pass for reachable paths |
| Availability predicate + no double claim in a tick | source-verified | `MACHINE_AT_FULL_CONDITION` `:65-71`, `STRUCTURE_AT_FULL_CONDITION` `:333-339`; dispatcher idempotency `dispatcher.ts:774-820` | pass for reachable paths; dryer N/A |

## Full trace

- **Public tool/action + exact schema** — `repair_machine` keys `machineId`/`machine_id`, `conditionGain`, `vendor`, `express`, worker ids (`tools/input-schema-fallbacks.json`); `repair_structure` keys `structureId`/`structure_id`, `conditionGain`; `service_automation` key `assetId` [source-verified].
- **Registration / availability predicate** — `repairToolEntries` folded into `TOOL_REGISTRY` (`tools/registry.ts:380-429`), uniqueness `:432-441`; no availability predicate binds a dryer [source-verified].
- **Handler** — `repair_machine` finds a machine by id (`machinery-repair.ts:41-50`), gates condition gain/vendor/worker (`:52-116`); `repair_structure` finds a structure by id (`:306-319`), computes engine-derived cost from resale basis (`:340-343`) [source-verified].
- **Engine mutation** — machine repair uses `repairMachine` with downtime/parts; structure repair writes condition/resale/storm flags (`:347-369`); controller service writes `conditionPct=100` [source-verified].
- **Scheduler / Night caller** — repair actions are synchronous tools; repaired machines auto-resume paused orders (per `lat.md/scheduler.md:67`) — not dryer-related [source-verified].
- **Persisted state + invariants** — `MachineState`/`StructureState`/`AutomationAssetState` are distinct records; no dryer record to repair [source-verified].
- **Observation / alert** — `get_structure_status` names enabling tool `repair_structure` (`infrastructure.ts:220-247`); `get_automation_status` names `service_automation` (`operations.ts:685-691`); no dryer repair alert [source-verified].
- **Ledger / NAV settlement** — `repairs`/`cash` postings once (`machinery-repair.ts:370-387`); NAV machine/structure/controller buckets recompute from condition (`scoring.ts:190-201,462-465`) [source-verified].
- **Exact source symbols** — `repairToolEntries` (`tools/registry/machinery-repair.ts:29`); `repair_machine` (`:33-295`); `repair_structure` (`:298-395`); `service_automation` (`tools/registry/operations.ts:646-667`); `repairMachine` (`engine/machinery.ts`); `automationCapitalCents` (`engine/scoring.ts:190-201`); `idempotencyKey` (`runner/dispatcher.ts:774-793`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for prompt intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partially | repair tools exposed, none targets dryer [source-verified] |
| Reachable | Partially | machine/structure/controller targets reachable; dryer absent |
| Executed | Pass | reachable repairs mutate real state [source-verified] |
| Effective | Partially | dryer cannot be restored (DRYER-005) |
| Observable + recoverable | Partially | enabling tools for structures/controller; not dryer |
| Settled + durable | Pass | costs post once; NAV recomputed [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

DRYER-005 (High), DRYER-014 (Low). See `findings-and-fixes.md`.
