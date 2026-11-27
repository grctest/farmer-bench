# Findings and fixes — the processing custom slaughter farmer

Severity is relative to the narrow lens of this audit (not whole-farm profitability). Every row is either a source-verified file/symbol caller chain or an artifact-verified reference-year gap; no runtime result is claimed.

## Ranked findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | No reference-year scenario for processing receivable to cash | scripted.ts:1216-1226; scripted-year-baseline.json |
| F-02 | LOW | Booked processing receivables absent from `get_processor_queue` read | registry-livestock-depth.ts:79-118; markets.ts:1364-1398 |
| F-03 | LOW | Duplicate dead `processorDeliveryAccepted` re-exported | engine/livestock-depth.ts:393; engine/livestock.ts:723 |
| F-04 | LOW | Dressing shares hard-coded in the sale tool | markets.ts:1238-1258 |
| F-05 | INFO | Runtime probe blocked by mount EIO | README Probe note |

## Detailed fixes

### F-01 (MEDIUM) — No reference-year processing evidence

**Evidence:** The only livestock auction scenario calls `cull_livestock`; no scenario calls `send_to_processing`.

**Fix:** Add `processing_receivable` with a 14-day advance and assert the cash posting and herd change.

### F-02 (LOW) — Queue read omits booked items

**Evidence:** `manageProcessorQueue` returns a slot plan, not the scheduled `kind: 'processing'` items.

**Fix:** Include booked item ids/due days/amounts in the read payload.

### F-03 (LOW) — Dead duplicate helper

**Evidence:** `processorDeliveryAccepted` (`engine/livestock-depth.ts:393`) has no caller and is documented as dead at `livestock-tick.ts:2-5`.

**Fix:** Remove it and the barrel re-export at `engine/livestock.ts:723`.

### F-04 (LOW) — Hard-coded dressing yields

**Evidence:** `markets.ts:1238-1258` uses 0.62/0.74/0.72 inline.

**Fix:** Publish a `PROCESSOR_DRESSING_SHARE` register and read it from both tool and quote paths.

### F-05 (INFO) — No runtime claim

**Evidence:** CLI attempts aborted with EIO before any tool call.

**Fix:** Re-run the seed-1 send-and-wait probe on a clean mount.

---

Back to [README](README.md)
