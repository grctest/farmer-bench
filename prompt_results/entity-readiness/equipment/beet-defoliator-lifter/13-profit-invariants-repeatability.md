# 13. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day run through purchase or lease, diesel, attach/travel, service, parts, lay-up and resale against the co-op settlement for the sugar and tare actually earned (including clamp frost losses). Repeat a second season to prove condition, hours, service, clamp and quality memory persist, then prove guard paths fail safely. Do not infer set profitability from the scripted reference or one seed; report technical support and economic viability separately.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Ledger reconciles on a buy-then-resell cycle | `buy_machine` → `equipment` debit / `cash` credit; `sell_machine` → `equipment` credit / `cash` debit; `postLedgerEntry` (`engine/ledger.ts` 150) | source-verified | Pass structurally — double-entry balanced; no mint |
| Fuel, attach/travel, service, parts, lay-up all post to the ledger | `refuel` (`tools/registry/machinery-logistics.ts` 774); `switchHoursPending` (time, not cash); `schedule_maintenance`; `repair_machine`; `lay_up_machine` (8,500¢) | source-verified | Pass — every cost is a debit against `cash`/`fuel`/`repair`/`inventory` |
| Co-op settlement uses the earned sugar/tare | `sugarBeetQuality` → lot `valueCents`, `grade`, `quantity` at harvest; `deliver_to_coop` settles the lot | source-verified | Pass for the math; the contract gate is absent (BEET-01) |
| Clamp frost losses reach settlement | `applyRootFrostExposure` shrinks quantity/value; settlement reads the shrunk lot | source-verified | Pass |
| 365-day run reaches terminal state without harness faults | requires a live run | not re-probed | **Not verified** — no fixed-seed dispatcher probe executed |
| State persists across a year boundary | `state.clock.yearIndex`; machine/service/clamp quality memory are state fields | source-verified | Pass in structure — `machine.condition`, `engineHours`, `odometerKm`, `storageQuality`, `storedYearIndex/Day` survive ticks |
| Second-season acquisition possible | `buy_machine` / `lease_machine` with a `yearIndex = 1` clock | source-verified | **Fail (BEET-03, BEET-04)** — `liftingWindowRefusal` refuses again in season 2, and the planting-window guard blocks new purchases after run day 29 |
| Guard paths fail safely across years | `machineCapabilityVerdict`; `assertStateInvariants` | source-verified | Pass in structure |
| No asset duplication across a sale/re-buy | `nextEquipmentPurchaseSequence` monotonic; `DUPLICATE_EQUIPMENT`; sold machine removed | source-verified | Pass |
| Economic viability | requires a live run | not measured | **Not verified** — no seed-1 or generic-reference profitability claim is made |

## End-to-end trace

- **Public tool/action**: the full loop is `sign_marketing_contract` → `buy_machine`/`lease_machine` → `configure_machine` → `harvest_field` → `store_root_crop` → `manage_storage` (`protect_clamp`) → `sell_spot` (a sugar-beet lot is `t`, so `deliver_to_coop` refuses it — BEET-07) → `lay_up_machine` → `sell_machine`/`list_machine_auction` → `settle_machine_auction`.
- **Schema**: all tools expose closed schemas; equipment ids are catalog truth.
- **Handler / engine mutation**: see stages 01–11.
- **Scheduler/Night**: `runTick` (`engine/tick.ts` 83) over the canonical system order, with `machinery` after `agronomy` (so crop progress/harvest precedes machinery wear in the tick).
- **Persisted state**: `state.clock`, `state.machinery`, `state.inventory`, `state.ledger`, `state.workOrders`, `state.notices`.
- **Observation/alert**: `buildObservation` (`engine/observe.ts` 5509) is the per-tick summary surface.
- **Ledger/NAV**: `scoreFarmRun` (`engine/scoring.ts` 1408) sums `machine.resaleValueCents`; sold assets are removed so proceeds and asset never double count.
- **Invariants**: `assertStateInvariants` (`engine/state/invariants.ts` 256) on post-invoke state (`runner/dispatcher.ts` 1660) and at tick close.
- **Exact source symbols**: `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, `buildObservation`, `applyCropWorkOrderCompletion`.

## Verdict

**Not verifiable** at runtime; source-verified structurally.

- Technical support for a single season: the loop is wired end to end (identity → acquisition → configure → harvest → clamp → delivery → lay-up → resale), with the four gate defects above.
- Repeatability: **broken** — the season-2 acquisition path is refused by BEET-03 and BEET-04, so a 730-day or two-season run cannot re-buy or re-lease the set.
- Economic viability: **not measured**; the scripted reference's profitability is not evidence for this entity, and no fixed-seed dispatcher run was executed.
