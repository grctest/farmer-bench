# Stage 3 — Application mechanics — `mycorrhizal_inoculant / seed_treatment`

Application stores a dated record with live uptake 1.12 (120 d) and 1.05 (60 d). Both durations fit within one crop year; neither has an N or water effect. `seed_treatment` is applied as a field record, not attached to a seed lot.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Uptake 1.12 (120 d) and 1.05 (60 d) live in agronomy | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:33-50; agronomy.ts:1164 |
| Durations 120/60 d do not hit the 730-day cap | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:123 (`min(730, day+days)`) |
| Water uplift 0 and N credit 0 for both | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:38-39, :47-48 |
| `seed_treatment` has no seed-lot/planting caller | source-verified | FINDING (High) | grep: only soil-amendments.ts:42-43 |
| Stacking product 1.176 < 1.2 cap | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#MAX_AMENDMENT_UPTAKE_FACTOR:60, :173-175 |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment` field + biological id; no seed lot id, rate or units argument.
- **Registration/availability.** As stage 1.
- **Handler.** `tools/registry/soil-amendments.ts:27` → `applySoilAmendment:99`.
- **Engine mutation.** Record appended; `amendmentUptakeFactor` read in `agronomy.ts:1164`; no water/N path.
- **Scheduler/Night caller.** `agronomy.ts#createAgronomySystem` in `runTick`.
- **Persisted state/invariants.** `field.amendments` with `untilDay`/`untilYearIndex`; uptake capped 1.2, records capped 6.
- **Observation/alert.** `get_amendment_status` discloses records/factors.
- **Ledger/NAV.** One posting; quality value at sale.
- **Exact source symbols.** `soil-amendments.ts:33-50,99-176`; `agronomy.ts:1164`.
- **Evidence class.** Source-verified; runtime not probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS (field uptake). Observable PARTIAL. Settled/durable PASS. Repeatable PASS. Finding: seed treatment not seed-bound.

## Stage verdict

**Partially functional** — uptake source-live; seed-treatment application semantics drifted.
