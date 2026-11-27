# Stage 8 — Winter lay-up and cold start

**Stage verdict:** Partially functional. The 8,500¢ lay-up posting, the Night lay-up pass, the 0.25 cold-start risk and the ≤8%/≤6-exposure cold-soak loss are live. However: lay-up does not remove the tractor from work capacity; the status tool reports cold-start risk backwards; and the cold-exposure write bypasses the canonical condition-write helper. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` 8500¢ | `engine/machinery-system.ts#cost:968`; `tools/registry/machinery-logistics.ts#layUpToolEntry:705-810` (ledger `:751-767`, cash recompute `:779-783`) | `source-verified` | Executed / Settled | Pass — once per machine/year; Night pass skips already-laid machine (`machinery-system.ts:1002-1004`) |
| `applyMachineLayUp` invoked at Night by machinery system | `engine/machinery-system.ts:305-309`, `#applyMachineLayUp:990-1057` | `source-verified` | Executed | Pass — `realism_v1` auto-lays-up in freeze; `standard` requires `layUpRequested` tool stamp |
| Cold start summer diesel in freeze → 0.25 | `engine/machinery.ts#coldStartFailureRisk:997-1004`; `engine/machinery-system.ts:181-185` | `source-verified` | Effective | Pass in engine; status tool inverted (`UT75-002`) |
| Cold exposure ≤8%/night, ≤6 exposures/yr, consumes persisted state | `engine/machinery.ts#machineColdExposureLossPct:1011-1028` (`Math.min(8, ...)`); `engine/machinery-system.ts#applyMachineColdExposure:1064-1136` (`exposureCount >= 6 ? 0 : ...` at `:1102-1103`, stamps `lastColdExposureDay`/`coldExposureCount`) | `source-verified` | Effective / Durable | Pass — condition loss persisted; laid-up machines protected |
| Lay-up prevents work | grep: `laidUp` only in `machinery-system.ts`, `observe*.ts`, status | `source-verified` | Effective | **Fail** — no capacity/binding gate (`engine/scheduler/capacity.ts:87-93`, `engine/scheduler/machine-capability.ts:74-104`) (`UT75-007`) |
| Canonical condition write on cold exposure | `engine/machinery.ts#withRecomputedResale:286-298` vs `engine/machinery-system.ts:1108-1118` | `source-verified` | Durable | **Fail** — direct `resaleValueCents` write bypasses canonical helper (`UT75-012`) |

## Full end-to-end trace

- **Public tool / exact schema:** `lay_up_machine` (`action: lay_up_machine`, `phase M/A/E`, **hand-written closed** `inputSchema` with only `machineId` at `machinery-logistics.ts:714-720`); `refuel` with `grade: 'winter'` (stage 5) is the enabling cold-start protection; `get_machinery_status` exposes `laidUp`, `layUpYearIndex`, `winterDiesel`, `coldStartRiskPct` (`tools/registry/machinery.ts:262,279-285`).
- **Registration / availability:** `layUpToolEntry` included once via `machineryToolEntries` (`tools/registry/machinery.ts:1507`); uniqueness asserted.
- **Handler:** `layUpToolEntry.invoke` (`machinery-logistics.ts:721-808`): rejects `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `INSUFFICIENT_FUNDS`; stamps `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay`; posts ledger + notice.
- **Engine mutation:** Night `applyMachineLayUp` (stamps `laidUp`/year/day, posts cost when tool not already used), `applyMachineColdExposure` (condition/resale loss, exposure counters); `applyMachineOdometer` (realism-only).
- **Scheduler / Night caller:** `createMachinerySystem` Night block (`machinery-system.ts:305-309`) calls odometer → lay-up → cold-exposure in that order; scheduled maintenance before them (`:301-303`).
- **Persisted state + invariants:** `machine.laidUp`, `layUpYearIndex`, `layUpRequested`, `coldStartRiskPct`, `lastColdExposureYearIndex`, `lastColdExposureDay`, `coldExposureCount`, condition/resale; invariant bounds condition 0..100.
- **Observation / alert:** `MACHINE_LAID_UP` notice (`machinery-system.ts:1042-1054`), `MACHINE_COLD_EXPOSURE` notice (`:1124-1135`), `FUEL_GELLING_RISK` (`:867-917`), `machine:laid_up`/`machine:cold_start` alerts (`observe-alerts.ts:921-940`); these notice codes are passive (no enabling tool — `UT75-008`).
- **Ledger / NAV settlement:** lay-up debits `repairs`, credits `cash` (both tool and Night path, never twice per year); cold loss lowers `resaleValueCents` → NAV machinery bucket.
- **Callers / rollback / duplicates / units:** `uniqueNoticeId` dedupes notices; `ALREADY_LAID_UP` guards double-posting; `machine_id` alias rejected by hand-written schema before normalization (`UT75-011`); no caller-controlled cost/risk.

## Finding references

- `UT75-002` — inverted cold-start risk in `get_machinery_status` (High).
- `UT75-007` — laid-up tractor remains bindable to work (Medium).
- `UT75-008` — cold/fuel notices passive in observation (Medium).
- `UT75-011` — `lay_up_machine` schema omits `machine_id` alias (Low).
- `UT75-012` — cold-exposure bypasses canonical resale write (Low).
