# Stage 1 — Orientation

> **Post-remediation status (2026-12-31):** DC-10 is implemented and verified — `get_dairy_status` and `get_herd_status` publish `milkKgPerDay` from the calibrated Wood curve. The audit below is retained as the pre-remediation snapshot.

Can a correct agent see age, production, condition, SCC, cull class/value,
empty stalls, replacement due and slot capacity before it commits a turnover
decision? Traced: `get_herd_status`, `get_genetics`, `get_observation`,
`get_processor_queue`.

Evidence class for the table: `source-verified` (current tree). Runtime:
not re-probed.

## Tool surface

| Tool | Registry | Domain / phase | Availability predicate | Handler |
|---|---|---|---|---|
| `get_herd_status` | `foundationToolEntries` (`foundation.ts:1429`) placeholder order 130 | `livestock`, `*` | default admitted (read tool) | `invokeE2('get_herd_status', …)` → `foundation.ts:1161` handler, data block `~480-760` |
| `get_genetics` | `advanced-systems.ts:2979` | `genetics`, `*` | admitted | `getGeneticsStatus` (`registry-livestock-depth.ts:930`) |
| `get_observation` | `registry/observe.ts:328` | `observe`, `*` | admitted | `buildObservation` (`observe.ts:5509`) → `buildSalesObservationSlices` (`observe-views.ts:1574`) |
| `get_processor_queue` | `registry/markets.ts:2593` | `markets`, `*` | admitted | `manageProcessorQueue` (`registry-livestock-depth.ts:99`) |

All four are provider-visible, read-only, and phase-unrestricted. None is a
placeholder or a duplicate registration.

## Signal visibility

| Signal | Visible? | Exact read path | Class |
|---|---|---|---|
| Age | yes | `get_herd_status` per-herd `newborn.daysSinceBirth` (`foundation.ts:675`); `get_genetics.ageDays` (`registry-livestock-depth.ts:1009`); observation herd reads | source-verified |
| Production | partial | `get_herd_status` exposes `lactationDay`, `scc`, `mastitis`, `milkFatPct`, `milkProteinPct`, `dairy.rationBasis`; `productUnits` appears in the observation herd view. A **daily milk yield forecast is not published** in these reads (`DC-10`) | source-verified |
| Condition | yes | `get_herd_status.conditionScore` (falls back to `conditionScoreFromHealth(healthPct)`) | source-verified |
| SCC | yes | `get_herd_status.scc`; `manage_dairy action=get_dairy_status` (`animal-care.ts:2349`) also returns `scc`, `mastitis`, withdrawal ticks | source-verified |
| Cull class / value | yes (via observation) | `get_observation.sales.culls[]`: `cullClass`, `monthsLate`, `reason`, `readQuoteCentsPerHead`, `priceMultiplier`, `priceNote`, `enablingTool: 'manage_livestock action:sell'` for every non-`prime` herd (`observe-views.ts:2298-2325`). `get_herd_status` itself does **not** publish cull class or quote | source-verified |
| Empty stalls | derived only | No `emptyStall` field. Agent compares `get_herd_status.head` against `housing.capacityHead` and the `replacement.replacementTargetHead`/`replacementDue` block | source-verified |
| Replacement due | yes | `get_herd_status.replacement = replacementTargetForHerd(...)` (`foundation.ts:504`): `replacementRate`, `replacementTargetHead`, `replacementDue`; `get_genetics` repeats it (`registry-livestock-depth.ts:971`) | source-verified |
| Slot capacity | yes | `get_processor_queue` (`manageProcessorQueue`): `dailyCapacityHead`, `usedToday`, `remainingToday`, `capacityBasis`, and a 7-day `processorDeliverySlots` plan; `get_herd_status` also carries `processorPickupDue` / `processorPickupRisk` / `processorPickupMissProbability` | source-verified |
| Sale-gate state | yes | `get_herd_status.withdrawal` (`active`, `ticksRemaining`, `blockingTreatmentId`), `standstill`, alerts `WITHDRAWAL_ACTIVE`, `STANDSTILL_BLOCK`-style state; `get_observation` carries the same gate summaries | source-verified |

## Gate verdicts for this stage

| Gate | Result |
|---|---|
| Exposed | pass — one entry each, correct domains/phases, no shadow registration |
| Reachable | pass — all read tools phase `*`, admitted, no cash/inventory prerequisite |
| Executed | pass — real read handlers (no work orders) |
| Effective | pass (reads only) |
| Observable | pass with `DC-10` (no direct daily milk yield); cull class/quote is observable through `get_observation`, not `get_herd_status` |
| Settled / durable | n/a (read-only) |
| Repeatable | pass (pure reads) |

## Notes

- The level of livestock detail matters: at `individual` detail Night's
  `perHeadDairyAuthority` overwrites the aggregate `herd.scc` with the worst
  per-cow SCC (`livestock-detail-tick.ts:324-399, 656-659`), so the herd-level
  cull class can flip on the worst cow's SCC. At `herd` detail the SCC is the
  aggregate value.
- `get_herd_status.replacement` is advisory data derived from the default
  replacement rate (`DEFAULT_REPLACEMENT_RATES.dairy_cow = 0.30`), not a
  scheduled action — see stage 6 and `DC-02`.

