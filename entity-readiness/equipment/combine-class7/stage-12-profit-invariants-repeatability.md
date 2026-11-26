# Stage 12 — Profit, invariants and repeatability

**Stage verdict:** Partially functional technically; economic viability **Not verifiable** from this source-only audit. All claims `source-verified` unless labelled; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon; a second season is considered for persistence.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| One fixed-seed year can be reconciled through cost categories | Purchase `buy_machine` (`tools/registry/machinery.ts:309-506`), fuel `refuel`/`postWorkOrderCosts` (`machinery-logistics.ts:182-472`, `scheduler/index.ts:1212-1254`), rotor/cracked loss (`crop-completion.ts:995-999,1148`), rock damage (`crop-completion.ts:1003-1019`), maintenance (`machinery-system.ts:1138-1235`), repair (`machinery-repair.ts:33-294`), lay-up (`machinery-logistics.ts:705-810`), sale/auction (`machinery.ts:509-633`, `machinery-auction.ts:25-428`) | `source-verified` | Settled | Partial — all postings exist; `CC7-004` double-charges fuel and `CC7-001` removes the advertised loss from graded bushels |
| Graded bushels → receivables → NAV | `harvestToInventory` (`harvest.ts:418-476`) → `sell_spot`/elevator settlement → `engine/scoring.ts:461-462,549,571` | `source-verified` | Settled | Pass |
| Second season: hours, condition and 365-day calibration clock persist | `machine.engineHours`/`condition`/`calibrationDays` live on `MachineState`; `dayOrdinal(yearIndex, day)` (`machinery.ts:367-376`) and `calibrationOverdue` compare absolute ordinals (`calibration.ts:202-230`); `applyMachineLayUp` keys `layUpYearIndex` (`machinery-system.ts:1002-1003`); cold exposure resets count per `lastColdExposureYearIndex` (`:1098-1101`) | `source-verified` | Durable | Pass — no cross-year reset of hours/condition/calibration is source-verified |
| Guard paths fail safely (mud, frost, settings, empty tank, breakdown, cold start) | stage 11 matrix; all rejections return unchanged `state` | `source-verified` | Repeatable | Pass (source-level); runtime not probed |
| `assertStateInvariants` includes the asset and its losses | `engine/tick.ts#runTick:102-104`; `engine/state/invariants.ts:89-98,789-842,892-905`; `engine/state/invariants-extra.ts#assertConditions:644-669` | `source-verified` | Durable | Pass — lot values and machine money/condition checked each tick |
| `scoreFarmRun` includes relevant assets and liabilities | `engine/scoring.ts#scoreFarmRun:813`, machinery bucket `:461-462,549,571`; auction commission/transport in `auctionSettlement`; lease obligations in Night pass | `source-verified` | Settled | Pass |
| 365-day run reaches terminal state without harness faults | horizon guard `runner/dispatcher.ts:1196-1223` (`LIMIT_REACHED`, `enablingTool: end_day`); handler exception classification `:1390-1407` | `source-verified` | Repeatable | Pass by construction; **no runtime run executed**, so no runtime success claimed |
| Entity profitability | no fixed-seed dispatcher probe authorized; README:3-5 publishes a whole-farm scripted driver result (seed 3 profitable, seeds 1–2 not) that is not a combine-only P&L | `committed-artifact` for the published baseline; not evidence for this entity | Repeatable / economical | **Not verifiable** — the benchmark's generic profitability neither proves nor disproves combine-class7 profitability |

## Full end-to-end trace

- **Public tool / exact schema:** full combine tool family as catalogued in stages 1–11; no `unload_grain` tool.
- **Registration / availability predicate:** `TOOL_REGISTRY` immutable and unique (`tools/registry.ts:380-441`); `availableToolsForState:498-517`; `providerVisibleTools:520-522`; `exportToolSchemas:586-644`; no duplicate registrations found across the machinery entries.
- **Handler:** every combine action invoked via `runner/dispatcher.ts:1385-1389` after `validateToolArgs` `:1169` and alias normalization; result codes narrowed at `:1408-1419`.
- **Engine mutation:** acquisition → work/wear/refuel → repair/lay-up → sale/auction as traced; losses minted in `crop-completion.ts`, not in the advertised machinery settlement branch (`CC7-001`).
- **Scheduler / Night caller:** `CANONICAL_SYSTEM_ORDER` (`engine/tick.ts:26-43`) runs scheduler then machinery then finance/scoring/observation; `runTick` advances the clock and asserts invariants each phase.
- **Persisted state + invariants:** machine, lot, ledger, scheduled, notice and auction state all in `FarmState`; invariants asserted per tick; scoring includes machinery NAV.
- **Observation / alert:** `buildObservation` (`engine/observe.ts#buildObservation`) plus `get_machinery_status`; stale fuel panel `CC7-010`.
- **Ledger / NAV settlement:** single posting per economic event except the source-verified duplicate fuel cash charge `CC7-004`; auction/private sale both lien-guarded and caller-price-free.
- **Callers / rollback / duplicates / units:** every named helper has at least one live caller except the advertised settlement branch (`combineRotorLossPct`/`crackedGrainDockPct` have a caller that is short-circuited, and `headerMismatchOutcome` is disclosure-only); no caller-controlled price appears in sale/repair/refuel; quantities are integers; IDs minted with `nextSequenceNumber`/`uniqueNoticeId`.

## Verdict split

- **Technical support:** Partially functional — the buy → harvest → wear/refuel → repair/lay-up → sale/auction chain is source-wired and settles, but grain-tank/unload, the advertised settings/calibration settlement and the cold-start readout have live gaps.
- **Economic viability:** Not verifiable — no dispatcher run was executed; `CC7-004` and `CC7-001` mean even a source-derived P&L would be an upper/lower-bound artifact, not evidence of entity profitability.

## Finding references

- `CC7-001` (High), `CC7-002` (High), `CC7-004` (Medium), `CC7-005` (Medium), `CC7-006` (Medium), `CC7-007` (Medium), `CC7-003` (High).
