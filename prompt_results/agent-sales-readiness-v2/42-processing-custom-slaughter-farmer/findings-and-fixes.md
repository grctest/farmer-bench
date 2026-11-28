# Findings and fixes — the processing custom slaughter farmer (re-run)

Severity is relative to the processing-receivable lens. Evidence labels: **source-verified**, **runtime-probed** (seed-1 `farmbench play`), **committed-artifact** (`scripted-year-baseline.json` / `scripted.ts`). The prompt's headline suspicion (unwired acceptance helper) is RESOLVED.

## Ranked findings (4 open)

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | No reference-year scenario for processing receivable to cash | committed-artifact: `scripted.ts:1216-1226` uses `cull_livestock`; baseline has no processing scenario |
| F-02 | LOW | Booked processing receivables absent from `get_processor_queue` read | source-verified: `registry-livestock-depth.ts:79-119`; `markets.ts:1506-1514` |
| F-03 | LOW | Dead duplicate `processorDeliveryAccepted` still re-exported | source-verified: `livestock-depth.ts:393`, `livestock-tick.ts:5`, `livestock.ts:719` |
| F-04 | LOW | Dressing shares hard-coded in the sale tool | source-verified: `markets.ts:1238-1258` |

## Detailed fixes

### F-01 (MEDIUM) — No reference-year processing evidence
Add `processing_receivable` calling `send_to_processing` on a ready herd, then advance 14 days and assert the `cash` debit / `receivables` credit and the herd change; add to the baseline generator and `scripted-year-baseline.json`.

### F-02 (LOW) — Queue read omits booked items
Map due `kind:'processing'` scheduled items into a `bookings` array in `manageProcessorQueue` (`registry-livestock-depth.ts:79-119`) with `id`, `herdId`, `dueDay`, `amountCents`.

### F-03 (LOW) — Dead duplicate helper
Remove `processorDeliveryAccepted` (`engine/livestock-depth.ts:393`) and its re-export at `engine/livestock.ts:719`. Keep the live `processorDeliveryAcceptance` (`livestock-processing.ts:738`, callers at `markets.ts:1294` and `registry-livestock-depth.ts:563`).

### F-04 (LOW) — Hard-coded dressing yields
Publish `PROCESSOR_DRESSING_SHARE` in `engine/livestock-processing.ts` and read it from both `markets.ts:1235-1257` and the quote path.

## Resolved since the prior sweep

- **Prior headline suspicion ("`processorDeliveryAcceptance` unwired") — RESOLVED, source-verified:** two live callers at `markets.ts:1294` and `tools/livestock/registry-livestock-depth.ts:563`; rejection path returns `DELIVERY_REJECTED` with reasons.
- **Prior F-05 (EIO probe blocked) — RESOLVED, runtime-probed:** seed-1 play works; `get_processor_queue` returned the H-001 accepted entry with capacity 60/60 and `queued:[]`; `send_to_processing` is in the dispatcher tool list.
- **"Receivable never converts" seam — RESOLVED, source-verified:** `settleDueProcessing` at `market-system.ts:324,862-911`.

Back to [README](README.md)
