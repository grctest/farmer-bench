# Stage 3 — Application mechanics — `biochar`

Application stores a dated 730-day record with live uptake 1.07 and water +0.12. The 730-day duration is capped at absolute day 730, so an application after day 1 receives less than 730 days of effect; `untilYearIndex` carries it into the next year.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Uptake 1.07 and water +0.12 live | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:25-31; agronomy.ts:1164, :1399 |
| `untilDay = min(730, clock.day + 730)` truncates mid-season applications | source-verified | FINDING (High) | src/farmbench/engine/soil-amendments.ts:121-131 |
| `untilYearIndex` spans year boundary | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:130, 82-96 |
| N credit is 0 (no soil N path) | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:30; crop-nutrients.ts:42-44 |
| Application does not directly mutate `field.soil` | source-verified | PARTIAL | src/farmbench/engine/soil-amendments.ts:99-160 |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment` field + biochar id; rate/units come from the profile × acres.
- **Registration/availability.** As stage 1.
- **Handler.** `tools/registry/soil-amendments.ts:27` → `applySoilAmendment:99`.
- **Engine mutation.** Record appended; `amendmentUptakeFactor`/`amendmentWaterFactor` read in agronomy; no N credit.
- **Scheduler/Night caller.** `agronomy.ts#createAgronomySystem` in `runTick`.
- **Persisted state/invariants.** `field.amendments` with `untilDay`/`untilYearIndex`; uptake capped 1.2, records capped 6.
- **Observation/alert.** `get_amendment_status` discloses records/factors.
- **Ledger/NAV.** One posting; quality/water value at sale.
- **Exact source symbols.** `soil-amendments.ts:24-32,99-190`; `agronomy.ts:1164,1399`.
- **Evidence class.** Source-verified; runtime not probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS. Finding: duration truncation.

## Stage verdict

**Partially functional** — effects source-live; advertised duration not fully delivered.
