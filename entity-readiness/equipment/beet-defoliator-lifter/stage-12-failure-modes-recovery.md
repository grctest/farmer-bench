# Stage 12 — Failure modes and recovery

**Stage verdict:** Partially functional (`BDL-001`, `BDL-002`, `BDL-003`, `BDL-005`, `BDL-006`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Guard forced | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| 42-day lead not cleared | `tools/registry-work-order-activation.ts:129-141`; `engine/machinery.ts#machineDelivered:390-398` | `source-verified` | Specific `MACHINE_NOT_DELIVERED` with available day/year; non-destructive. But no rejection when ordering too late (`BDL-002`) |
| Wrong crop scope | `machine-capability.ts:142-217` (fleet-wide `some()` fallback) | `source-verified` | **Not refused** — `BDL-001` |
| No co-op contract | `engine/timing-curves.ts#contractSettlementMode:813-819`, `#CONTRACT_FALLBACK_FACTOR:822` | `source-verified` | **Not refused** — priced 0.8× fallback (`BDL-002`) |
| Full clamp | `tools/registry/storage.ts:1446-1456` (`CAPACITY_EXCEEDED`, enabling `build_root_storage`) | `source-verified` | Specific and non-destructive |
| Clamp beyond 30 days / without frost protection | no clamp state seam; `advanceStoredCropQuality` has no hold/protection gate | `source-verified` | **Not enforced** — `BDL-003` |
| Mud / forced traffic | `engine/scheduler/index.ts:549-565`; `engine/machinery.ts#weatherWearMultiplier:95-118`, `#terrainFuelUplift:121-140` | `source-verified` | Specific pause unless `trafficOverride`; forced work priced |
| Frost | `tools/registry-work-order-harvest.ts:232-273` (`FROST_RISK` with override) | `source-verified` | Specific and non-destructive |
| Unqualified operator | `tools/registry-work-order-activation.ts:150-215`; `engine/scheduler/index.ts:525-546` | `source-verified` | Specific pause/reject |
| Dry tank | `engine/machinery-system.ts:276-288` (`machine refuel — tank dry`) | `source-verified` | Pass for tank-bearing machines; **set is outside regime** (`BDL-005`) |
| Grounded machine | `machine-capability.ts:81-92`; `activation:116-128` | `source-verified` | Specific `grounded_until_serviced` |
| Overdue service | no work gate; only hazard uplift and observation | `source-verified` | Partial (documented proxy) |
| Cold start | `engine/machinery.ts#coldStartFailureRisk:998-1004`; set has no tank | `source-verified` | **Not reachable for this set** (`BDL-005`) |
| Rejected quote / sale | `machinery-repair.ts:45-78,197-199`; `machinery.ts:526-547` | `source-verified` | Specific and non-destructive |
| No cash mint / duplicate asset / half-applied lift / stranded order | `buy_machine`/`sell_machine` post once; `applyHarvestCompletion` single writer; queued orders carry `activate_work_order` | `source-verified` | Pass structurally; no runtime proof |
| `assertStateInvariants` across failure/retry | `engine/state/invariants.ts:699,795,842,896-904,967` | `source-verified` | Pass structurally; no runtime proof |

## Full end-to-end trace

- **Public tool / exact schema:** all guards are reached through the same schemas as stages 2–11 (`buy_machine`, `harvest_field`, `activate_work_order`, `refuel`, `repair_machine`, `sell_machine`, `lay_up_machine`, `store_root_crop`); rejection codes are returned in the tool envelope data, not thrown.
- **Registration / availability predicate:** guards live in handlers/engine, not separate tools; no placeholder/shadow registrations.
- **Handler:** each rejection returns `state` unchanged (or a queued order with an `enablingTool`), so no partial mutation survives a failed call; dispatcher idempotency (`runner/dispatcher.ts#idempotencyKey:774-792`) prevents replay with a different payload.
- **Engine mutation:** only successful paths mutate; `withRecomputedResale` is the single condition-write site; `postLedgerEntry` is the single cash authority.
- **Scheduler / Night caller:** paused orders (`machine breakdown`, weather, refuel) carry `resumeConditions` and night scheduler revalidation (`scheduler/carry-over.ts#autoResumeDecision`); no auto-resume for operator pauses.
- **Persisted state + invariants:** held across tick via state seams; `assertStateInvariants` re-run on persisted reads.
- **Observation / alert:** enabling tools disclosed for proposed/queued orders, breakdown, cold start, lay-up, low reserve, lien release and capacity shortfall; `noticeEnablingTool` taxonomy in `observe-alerts.ts:1499+`.
- **Ledger / NAV settlement:** no posting on rejected calls; successful retries post once; NAV reads persisted truth.
- **Callers / rollback / duplicates / units:** no caller-controlled prices or capacities; all money integer cents; source-only — guard behaviour was not re-probed through the dispatcher.

## Finding references

- `BDL-001`, `BDL-002`, `BDL-003`, `BDL-005`, `BDL-006` — the five guards that do not bite for this set.
