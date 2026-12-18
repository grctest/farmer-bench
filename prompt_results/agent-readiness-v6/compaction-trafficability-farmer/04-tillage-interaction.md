# Stage 4 — Tillage interaction

**Stage verdict: Fully functional.** `set_tillage_system` persists a published
policy; `start_work_order operation=till` refuses no-till/strip-till, binds
through `activate_work_order`, and `applyFieldOperationCompletion` settles
residue, seedbed, fuel/wear and compaction once per order. **Evidence class:
source-verified**; runtime not re-probed.

## Public surface, registration, availability

| Tool / action | Exact source symbol | Registry | Phase / domain |
|---|---|---|---|
| `set_tillage_system` | `tools/registry/field-work.ts#fieldWorkToolEntries` L1693 | order 24.5 | `M/A/E` / `field_work` |
| `start_work_order` (`operation=till`) | `tools/registry/scheduler.ts#schedulerToolEntries` L342 → `tools/registry-work-orders.ts#createOperationWorkOrder` L822 | order 10 | `M/A/E` / `scheduler` |
| `activate_work_order` | `scheduler.ts` L388 → `registry-work-order-activation.ts#activateOperationWorkOrder` | order 12 | `M/A/E` / `scheduler` |

There is **no** `till_field` tool; the public path is `start_work_order` with
`operation: 'till'`, as the prompt instructs. No duplicate registration found.

## Exact schema / arguments observed

- `set_tillage_system`: `fieldId`/`field_id`, `tillageSystem`/`system` ∈
  `conventional|reduced|strip_till|no_till|ridge` (validated by
  `tillage-policy.ts#isTillageSystem` L59; unknown → `VALIDATION_ERROR`).
- `start_work_order`: `operation` (default `till`), `fieldId`, `depthCm` 0.1–20,
  `passes` 1–3, `trafficOverride`, `requiredAttachmentId`/`attachmentKind`;
  `planTillEffect` (registry-work-orders.ts L413–457) rejects out-of-band depth/
  passes and stamps `kind:'till_soil'`.

## Handler → engine mutation → settlement

| Step | Exact source symbol | Effect |
|---|---|---|
| Policy write | `field-work.ts#set_tillage_system` L1699–1718 | Persists `field.tillageSystem`; no ledger cost (strategy record only). |
| Policy table | `engine/tillage-policy.ts#TILLAGE_POLICIES` L19–56, `#tillagePolicyFor` L64 | Per-system fuel/erosion/residue/compaction multipliers: conventional 1/1/0.5/1; reduced 0.7/0.7/0.65/0.9; strip_till 0.5/0.5/0.75/0.8; no_till 0.05/0.25/0.9/0.7; ridge 0.8/0.6/0.7/0.85. |
| No-till refusal | `TILLAGE_FORBIDDEN_OPERATIONS` L71–79 (`strip_till`/`no_till` forbid `till`,`plow`); `registry-work-orders.ts` L967–977 returns `TILLAGE_SYSTEM_CONFLICT` with `tillageConflictReason`; also enforced in `hire-contractor.ts` L306–313, `coop-system.ts` L1040, and `invariants-extra.ts` L2237 | Public path refuses before a chargeable order exists. |
| Per-tick policy | `tillage-policy.ts#tillagePolicySettlement` L140–163 | Retention/residue decay and compaction relief even without a till pass; conservative default when `tillageSystem` absent. |
| Completion | `engine/crop-operations.ts#applyFieldOperationCompletion` L1596, till branch L1833–1956 | `machinePhysicsForOrder` L384–440 resolves implement weight/tyre/lane; `compactionAfterPass` L448–466 computes wet base + uplift; `residueRetention` L1889–1897, `compactionRetention`/`relieved`/`compacted` L1901–1956; `deepCompaction`/`rootingDepthCm` L1939–1951; seedbed stamp L1906–1913; failed-stand clearing L1972–1998. |
| Fuel/wear | `engine/scheduler/index.ts#runScheduler` (posts fuel/wear), `engine/machinery.ts#weatherWearMultiplier` L179–201, `#terrainFuelUplift` L205–224; policy fuel multiplier `tillageFuelMultiplier` L113 | Fuel scaled by policy (no_till 0.05×); mud/frozen/forced multipliers applied at the machinery pass; keyed by order id so replay is once-only. |
| Zone commits | `scheduler/zone-commit.ts#applyZoneCompletion` | `till` is in `ZONE_COMMITTABLE_OPS`; `zoneFactor = factor^(zoneAcres/orderAcres)` composes to the whole-field multiplier. |

## Persisted state, invariants, observation, settlement

- **State:** `field.tillageSystem`, `residueKgHa`, `compaction`, `deepCompaction`,
  `rootingDepthCm`, `seedbedPrepared`/`seedbedQuality`,
  `lastTillageYearIndex`/`lastTillageDay`, `plowRequiredNext`.
- **Invariants:** `state/invariants.ts#assertStateInvariants` L161 calls
  `assertTillageState`; `invariants-extra.ts` L2237 calls `assertTillageSystem`
  on every order.
- **Observation:** `get_field_status` publishes tillage-derived residue/soil via
  `observability.ts` L591–599; work-order status via `scheduler.ts` tool group.
- **Ledger/NAV:** till fuel/wear post through the scheduler/machinery path;
  `computeNav` (`scoring.ts#computeNav` L1032) reads compaction in the
  `environmentalQuality.soilQualityCents` bucket (L605–625), with forced
  haircut `0` (L1073) — book-only.
- **Repeatability:** `commitZone` and completion are idempotent; re-applying an
  order id settles the same effect data rather than minting a second mutation.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — two entries, correct phases/domains, schemas admit all arguments | Registry symbols above |
| Reachable | Pass — no hidden prerequisite; policy write has no cash gate | Handlers |
| Executed | Pass — no-till refusal + `activate_work_order` + real completion caller | L967–977, L1833–1956 |
| Effective | Pass — residue/erosion/fuel/compaction variables change; quality fold at harvest | `soilGradingQualityFactor`, `scoring.ts` |
| Observable/recoverable | Pass — `TILLAGE_SYSTEM_CONFLICT` names the system/reason | L970–975 |
| Settled/durable | Pass — once-keyed postings; invariants cover tillage and orders | `ledger.ts`, `invariants.ts` |
| Repeatable/economical | Pass (technical); economics not verifiable (Stage 7) | Above |

## Material claims

- **source-verified**: policy table, no-till refusal, residue/compaction
  settlement, fuel/wear multipliers, zone committability.
- **not re-probed**: no work order was activated or replayed.
