# Stage 3 — Cutting and curing

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Tool / action | Registration & availability | Handler → mutation | Scheduler / Night caller | Persisted state | Observation | Ledger | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|
| `manage_forage action=schedule operation=mow_forage` | order 24.85, phase `M/A/E`; `cropId` defaults to `alfalfa` when omitted (registry-work-order-forage.ts line 58) — a wrong-crop default is then caught by `forageCutBlockReason`/`forageSourceMatches` | Booking checks conflicting harvest/mow orders (`PRECONDITION_FAILED` naming the order), acres default (stand acres or `pastureAcres`), cut block reason; creates operation work order with effect `{kind:'forage_field', operation, cropId, storageId}` via `createOperationWorkOrder` | Completion: `crop-operations.ts#applyFieldOperationCompletion` forage branch → `forage.ts#applyForageWorkOrderCompletion` → `beginForageCut` (re-checks block reason; on failure returns state unchanged — F23-03) | Windrow record `{fieldId,cropId,cutYearIndex,cutDay,cutAcres,cutYieldKgHa,moisturePct≈55–88 from RH,qualityPct=baseQuality×standQuality,rainHits:0,status:'curing'}`; `lastForageCutYearIndex` stamped; pasture `forageKgHa` reduced pro-rata | `manage_forage status` windrows + `forage:rain:*` alerts | Work-order fuel/wear via scheduler | source-verified | Partial (F23-03) |
| `… operation=rake_forage` | Same tool; zones refused (`VALIDATION_ERROR` "must use the mowed area"); acres must equal `windrow.cutAcres` (±1e-9); crop must equal windrow crop | Completion: `qualityPct += 2` (capped 100), nothing else | Same completion seam | Windrow quality | Status | Scheduler costs | source-verified | Pass (thin mechanic, honest) |
| Night curing | — | `forage.ts#advanceForageNight` → `advanceCuring`: drying from `dailyWeather(seed, day)` temp/RH, rain >1 mm adds 9 pts moisture + 1 hit + −6 quality; status flips to `ready` at ≤ safe-band max (alfalfa 18%) | **Live Night caller**: `labor-system.ts#runNightDomainPasses` line 833, invoked from the labor tick only when `isNight` (line 1424) — once per night phase | Windrow moisture/quality/rainHits/status | `forage:ready:*` alert (medium) | None | source-verified | Pass |

## Trace

Curing cannot run on the cut day itself: `advanceForageNight` skips records whose cut ordinal equals today (line 694), then advances one weather day per Night. Moisture therefore falls only as fast as the seeded regional weather allows; a wet spell can pin a windrow in `curing` for many nights while quality floors at 35 and `rainHits` accumulate toward the salvage gate (Stage 4). The agent's recovery tools are exactly the status read (band + advice), waiting, and eventually salvage baling — all disclosed.

The one silent path is mow completion (F23-03): if the stand dies or is cut by another path between booking and completion, `beginForageCut` fails and `applyForageWorkOrderCompletion` returns the input state — the order completes, scheduler costs post, and no windrow, notice, or failure code reaches the agent. Bale failure, by contrast, is typed and requeued (Stage 4).

## Gate verdict: Partial

Exposed ✓ Reachable ✓ Executed ✓ Curing effective ✓ (seeded weather moves moisture/quality/status) Observable ✓ for curing, ✗ for failed mow completion (F23-03).
