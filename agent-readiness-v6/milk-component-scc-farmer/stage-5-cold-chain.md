# Stage 5 — Cold chain

## Stage verdict

Partially functional. Tank temperature warms/cools per tick from persisted cooler state, graded dump shares and notices fire, and paid recovery actions write real state; collection nevertheless accepts a caller temperature override that can bypass the collect-time warm-tank gate (source-verified; runtime not re-probed).

## Scope

Trace `manage_dairy action=cool_tank|service_cooler`, per-tick warming/cooling, dump shares, notices, recovery and Night emergency effects.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_dairy` at `src/farmbench/tools/registry/animal-care.ts:1252-1357` (phase `M/A/E`). | source-verified |
| Provider schema / fallback / aliases | Fallback admits `action`, `herdId`, `tankTempC`; handler ignores caller `tankTempC` for `manage_dairy` status/cool actions. | source-verified |
| Dispatcher validation | `validateToolArgs`; unknown action → `VALIDATION_ERROR`; low cash → `INSUFFICIENT_FUNDS`. | source-verified |
| Handler | `cool_tank` sets `tankTempC=3` after a 900-cent posting; `service_cooler` restores capacity 1.5 C/tick with a 4,500-cent posting; `get_dairy_status` reports `tankDumpShare`. | source-verified |
| Engine mutation | `src/farmbench/engine/dairy-operations.ts#dairyTankTick` (:216-234), `#nextTankTempC` (:106-147), `#tankDumpShare` (:189-203), `#tankDumpNotice` (:248-267); `src/farmbench/engine/livestock-tick.ts:925-935` persists the Nightly tank and dump share. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` and `livestock-tick.ts#advanceHerdForTick` run the tank tick; `observe-alerts.ts:1023` emits `WARM_TANK`/`COOLER_FAILURE` notices. | source-verified |
| Persisted state / invariants | `herd.tankTempC`, `herd.cooler`; `src/farmbench/engine/state/invariants-extra.ts` bounds cooler/temperature fields. | source-verified |
| Observation | `manage_dairy get_dairy_status`, `get_herd_status.dairy`, `get_observation` notices. | source-verified |
| Ledger / NAV / scoring | Paid recovery posts `utilities`/`repairs` debits and cash credits; dumped milk reduces inventory value and NAV. | source-verified |

## Positive path

A failing cooler warms the tank toward ambient; an agent pays for service, capacity returns and the next Night cools the tank back to 3 C with no dump.

## Negative / guard path

Tank ≥9 C dumps the whole load and raises `COOLER_FAILURE`; an unattended warm tank without an event raises `WARM_TANK`; insufficient cash blocks both recovery actions non-destructively.

## Citations

`src/farmbench/tools/registry/animal-care.ts:1261-1355`; `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `#nextTankTempC`, `#tankDumpShare`, `#tankDumpNotice`; `src/farmbench/engine/livestock-tick.ts:925-935`; `src/farmbench/engine/observe-alerts.ts:1023`.

## Stage findings

- **MC-02 — Medium:** `manage_livestock action=collect` overrides the persisted tank with `numberArg(input,'tankTempC',3)` (`registry-livestock.ts:727-730`), so a warm load can be minted into inventory; `sellLivestockProduct` re-derives temperature from state and applies the dump at sale.
