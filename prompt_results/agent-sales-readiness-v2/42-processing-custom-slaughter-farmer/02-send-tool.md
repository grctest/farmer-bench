# 02 Send tool

## Scope

Is `send_to_processing` exposed, reachable and mutating herd and delivery state?

## Source map

- `src/farmbench/tools/registry/markets.ts#send_to_processing` (line 1880; order 66).
- `src/farmbench/tools/registry.ts:1088` — registered tool name.
- `src/farmbench/engine/livestock-processing.ts` — `dressingShareFor` (79), `carcassWeightLb` (61), `processorDeliverySlots` (847), `processorDeliveryAcceptance` (1006), `processorTransportSettlement` (1160).
- `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` — head/book-value removal.
- Docs: `lat.md/livestock.md` (`send_to_processing` accepts `herdId`), `lat.md/livestock-systems.md` (carcass outlet, `spent-hens` per-head), `lat.md/marketing-channels.md`.

## What works

- **Exposed and reachable.** `send_to_processing` is in the markets registry and is returned by `get_observation`'s opportunities (`probe-orientation.seed1`).
- **Mutates real state.** A successful seed-1 call (`probe-send-slots-queue.seed1`):
  - removes `headCount` from `state.livestock` (or deletes the herd when it hits zero and has no poultry cycle);
  - appends a `scheduled` row (`kind: 'processing'`, `dueDay: 15`, `amountCents: 6018`);
  - posts the receivable and the book-value write-off: `POST-000002` (60-head send) is `debit receivables 9,027 / credit livestock 48,000 / debit losses 38,973` — the live-animal book value exceeds the cull payout, so the difference lands in `losses`;
  - raises processor standing 50→52 (`processorStandingDelta: 2`);
  - writes `extendedSystems.processorDeliveryUsage[YYYY-D]` and `processorSlotLedger[processor:YYYY-D]`.
- **Engine-derived price only.** Passing `priceCents`, `priceCentsPerHead`, `payoutCents`, `grade` is rejected before mutation. Probe: `VALIDATION_ERROR`, `issues: "must NOT have additional properties"`, `ignoredArgs: ["grade","priceCents"]`. The response publishes `payoutBasis`, `basePayoutCents`, `welfareMultiplier`, `transportPayoutMultiplier` and `carcassGrade` derived from state.
- **Pickup day is honoured.** `pickupDay` / `pickupYearIndex` are validated against the current day and the requested pickup day is the `slotDay` in the slot plan; `pickupDay` defaults to `day + round(14 / processorStanding.termsMultiplier)`.
- **Weight gate for unweighed meat herds.** Without a persisted `avgWeightKg`, swine/feedlot/broiler return `VALIDATION_ERROR` citing `manage_herd_work action:run_weigh_session`, so no zero-value receivable is ever booked.

## What is broken or missing

1. **Gate refusals do not cite the enabling tool.** `markets.ts:2018-2042` builds the refusal from `gate.code` / `gate.reason` but omits `gate.enablingTool` even though `livestockSaleGate` computes it (`livestock-sale-gate.ts:127, 534, 564`). Probe `probe-send-slots-queue.seed1` `gateRefusal`: keys are `[species, herdId, reason, daysRemaining]` for `STANDSTILL_BLOCK` — no `enablingTool`. The parallel outlets in `registry-livestock-depth.ts:299, 541` do include it, so the omission is specific to `send_to_processing`.
2. **The bought-herd standstill also blocks the existing herd.** Buying additional head of the same species merges into the existing herd and stamps a purchase movement, so the arrival standstill then blocks a `send_to_processing` of older animals in that herd (probe: `STANDSTILL_BLOCK`, `daysRemaining: 6`). That is defensible biosecurity, but the agent has no per-animal arrival date.
3. **No pre-commit quote** (see [01-orientation.md](01-orientation.md)): `payoutBasis` is only visible after the head is removed.
4. **`send_to_processing` has no explicit input schema**; injected keys are caught by the generic boundary validator, and the handler's own `ignoredArgs` list only covers a subset of them (`markets.ts:2207-2220`).

## Status

- Evidence class: `source-verified` + `runtime-probed` (`probe-send-slots-queue.seed1`, `probe-dressing-welfare.seed1`).
- Outcome: **works** for exposure, mutation and engine-derived pricing; refusal metadata is incomplete.

