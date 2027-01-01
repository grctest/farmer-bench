# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with fixed-seed `--seed 1` dispatcher probes.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Live caller chain |
|---|---|---|---|---|
| `src/farmbench/tools/registry/markets.ts#send_to_processing` | yes | yes | registry entry (line 1880) | `registry.ts:1088` → tool dispatcher |
| `src/farmbench/engine/market-system.ts#settleDueProcessing` | yes | yes | module-internal | `market-system.ts:571` (Night pass) |
| `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | yes | yes | `export function` (1006) | `markets.ts:2233`, `registry-livestock-depth.ts:677` |
| `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` | yes | yes | `export function` (847) | `markets.ts:2067`, `registry-livestock-depth.ts:115,712` |
| `src/farmbench/tools/registry/markets.ts#get_processor_queue` | yes | yes | registry entry (2593) | `manageProcessorQueue` (`registry-livestock-depth.ts:99`) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `export function` (5509) | observation read path |
| `src/farmbench/engine/livestock-processing.ts#processorCapacityForState` | yes | yes | `export function` (190) | `markets.ts:2064`, `registry-livestock-depth.ts:104,665` |
| `src/farmbench/engine/livestock-processing.ts#processorTransportSettlement` | yes | yes | `export function` (1160) | `markets.ts:2280`, `registry-livestock-depth.ts:742` |

Every anchor resolves; no cited symbol is uncalled. The prompt's "suspected dead/advisory seam" (`processorDeliveryAcceptance`) is **not** dead.

## Source files cited

- `src/farmbench/tools/registry/markets.ts` — `send_to_processing`, `get_processor_queue`
- `src/farmbench/engine/livestock-processing.ts` — slots, acceptance, dressing, transport
- `src/farmbench/engine/market-system.ts` — 14-day settlement
- `src/farmbench/engine/livestock-sale-gate.ts` — shared gate and enabling tools
- `src/farmbench/engine/observe.ts`, `observe-views.ts`, `profit-opportunities.ts` — reads
- `src/farmbench/engine/livestock-husbandry.ts` — arrival standstill
- `src/farmbench/tools/livestock/registry-livestock-depth.ts` — queue + sibling processor outlet

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/livestock-systems.md` | yes (line 103 processor capacity, gate codes) |
| `lat.md/tool-plumbing.md` | yes (line 19-25 processing queue) |
| `lat.md/finance-night.md` | yes (night settlement) |

## Runtime probes (seed 1)

| Probe | Transcript | Result |
|---|---|---|
| `probe-orientation.seed1.ts` | `.out` | observation has no processor slots/queue/dressing; queue tool works |
| `probe-send-slots-queue.seed1.ts` | `.out` | 40-head OK + 20-head `NO_DELIVERY_SLOT`; caller price rejected; gate refusal lacks `enablingTool` |
| `probe-dressing-welfare.seed1.ts` | `.out` | 600 kg feedlot × 62% dressing; welfare 83→79 changes payout 500,895→496,432 |
| `probe-acceptance-weight.seed1.ts` | `.out` | 5 kg broiler `DELIVERY_REJECTED ["overweight"]`; no `enablingTool` |
| `probe-settlement.seed1.ts` | `.out` | `PROC-0-1-1` receivable 9,027 settles day 15 night (`POST-000028`) |
| `probe-slot-pickup-day.seed1.ts` | `.out` | two bookings for the same pickup day accepted on different request days |
| `probe-year.seed1.ts` | `.out` (partial) | 365-day run; see [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

## Summary

- Anchors checked: 8; missing: 0; zero-caller: 0.
- Probes executed: 7 (1 partial-year).
- All `lat.md` references resolve.
- Fixed-seed contract: every probe uses `createRun({ seed: '1' })` and `createSession` / `invokeTool`.

## Implementation verification (2026-12-31)

- `bun test tests/unit/engine/agent-sales-readiness-v2-processing-custom-slaughter.test.ts` — **13 pass / 0 fail**.
- The worker's post-fix probes (pickup-day slot refusal, acceptance-weight bounds, cohort standstill) were run against the same seed-1 harness; no golden/reference artifacts were regenerated.

