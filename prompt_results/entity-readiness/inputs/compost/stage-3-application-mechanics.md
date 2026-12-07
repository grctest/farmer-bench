# Stage 3: Application mechanics

Entity `compost`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `apply_soil_amendment` (order 24.95, `field_work`, `M/A/E`) with no hand-written `inputSchema` ([[../../../src/farmbench/tools/registry/soil-amendments.ts]]:20-44). | source-verified |
| Window | Refused in `flowering`, `grain_fill`, `mature` (`AMENDMENT_OUT_OF_WINDOW_STAGES`, soil-amendments.ts:102-111, 235-237). | source-verified |
| Record | One bounded dated record with capped `untilDay` (≤730) and authored `durationDays` (soil-amendments.ts:301-317); cap 6 per field (71, 247-249). | source-verified |
| Ledger | `fertilizer` debit / `inventory`+`cash` credits (soil-amendments.ts:318-353); cash re-derived from the ledger (363-366). | source-verified |
| N credit | 18 kg/ha amortized over `persistenceDays × 4` ticks and applied within the dated window ([[../../../src/farmbench/engine/crop-nutrients.ts]]:42-59; [[../../../src/farmbench/engine/agronomy.ts]]:1363-1374). | source-verified |
| Uptake | `amendmentUptakeFactor` multiplies crop quality (agronomy.ts:1762; soil-amendments.ts:478-491). | source-verified |
| Water | `amendmentWaterFactor` scales water quality (agronomy.ts:2008; soil-amendments.ts:494-505). | source-verified |
| Idempotency | A same-amendment, same-day repeat returns `OK` with `costCents: 0` (soil-amendments.ts:253-262). | source-verified |

## Trace

- Public action: `apply_soil_amendment` (tools/registry/soil-amendments.ts:21).
- Handler: `applySoilAmendment` (soil-amendments.ts:221).
- Engine mutation: `field.amendments` record (355) plus ledger/cash/inventory (358-367).
- Scheduler/Night: the N credit is applied in the agronomy tick; the factors are read per tick.
- Persisted state/invariants: records validated against `isAmendmentId`, cap and `untilDay` bounds ([[../../../src/farmbench/engine/state/invariants-extra.ts]]:469-483).
- Observation: `get_amendment_status` returns records and live factors (tools/registry/soil-amendments.ts:46-76).

## Findings

- **C-3 (Low):** the prior claim "no application-window gate" is **not reproducible**; the stage window exists.
- **C-5 (Low):** `isActiveAmendment` uses `now <= end` (soil-amendments.ts:200-209) and the N credit checks `now > end` to stop (crop-nutrients.ts:54), so the last tick is inclusive and the credit runs one tick past the authored duration.
- **C-7 (Medium):** because the tool has no hand-written schema and is absent from `REQUIRED_TOOL_ARGS`, its required arguments are only as complete as the generated fallback table. This is the schema-parity risk the brief calls F-I4; the exact key set could not be enumerated from the minified JSON.

## Stage verdict

**Partial.** The application is real, priced, bounded and effective, but the schema contract and the duration boundary are imperfect.
