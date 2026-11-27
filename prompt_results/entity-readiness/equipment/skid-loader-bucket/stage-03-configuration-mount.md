# Stage 3 — Configuration and mount (`skid_loader_bucket`)

**Stage verdict: Partially functional (source-verified; SLB-02).**

## Full trace

| Gate | Evidence |
|---|---|
| Tool/action | `configure_machine` (order 47.5, domain machinery, action `configure`, phase M/A/E) — `src/farmbench/tools/registry/machinery-configure.ts:28-36`. |
| Schema | Generated closed schema admits `machineId`, `attachmentId`, `operation`, `cropId`, `headerId`, `options`, `implementWeightKg` (`input-schema-fallbacks.json` key `configure_machine`). |
| Availability | Phase-gated only; handler requires an owned power unit `machineId` (`:39-49`). |
| Handler | Resolves attachment by `machineId` or catalog id (`:120-142`), refuses single-capability/loader attachments with no operation and no live bound order (`:143-165`), calls `checkMachineConfigure` (`:229-249`), stamps `attachmentId` on the machine and its `configure` seam (`:508-554`). |
| Engine mutation | `checkMachineConfigure` validates hp/capability/mount and computes switch time/km (`machinery.ts:701-794`); switch hours are charged to a live bound order and operator pay (`registry/machinery-configure.ts:584-647`). |
| Scheduler/Night | Switch hours (0.5 h) and switch km (4 km at 8 kph) are stamped on the bound order; the scheduler consumes them on dispatch (`scheduler/index.ts`). |
| Persisted state/invariants | Attachment id stamped on `machine.attachmentId` and `machine.configure.attachmentId`; no duplicate-id or cross-machine guard beyond configure validation. |
| Observation/alert | `get_machinery_status` publishes `attachmentId`, `headerId`, `hoursUntilService`, `fuelTankL` and `coldStartRiskPct`; rejection carries `enablingTool: start_work_order`. |
| Ledger/NAV | No cash for a plain attach; factory options (if supplied) post equipment/cash and raise `fullConditionValueCents` (`:508-582`). |
| Exact symbols | `machinery.ts#ATTACH_SWITCH_HOURS` (0.5, `:634`), `#SWITCH_TRAVEL_KMH` (8, `:639`), `#checkMachineConfigure`, `registry/machinery-configure.ts:143-165,229-256,584-647`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| 0.5 h switch time and 8 kph switch travel | source-verified | `checkMachineConfigure` returns `switchHours = 0.5` for an attachment change and `switchKm = 0.5 × 8 = 4` when no catalog road speed is published (`machinery.ts:775-790`); skid loader rows have `working_speed_kph: null` → `FALLBACK_TRAVEL_SPEED_KMH = 8`. |
| `self_propelled` with no separate power requirement | source-verified | Catalog `mount: self_propelled`, `required_power_hp: null` (`equipment.json:443-445`); `checkMachineConfigure` hp gate applies only when `requiredPowerHp !== null` (`machinery.ts:729-743`). |
| A job needing a different attachment is refused with an actionable path | source-verified for activation; source-verified-friction at configure | `machineCapabilityVerdict` refuses a mismatched `requiredAttachmentId`/`attachmentKind` with `IMPLEMENT_INCOMPATIBLE` and `enablingTool: configure_machine`/`buy_machine` (`machine-capability.ts:347-386`). Configure itself refuses a loader attachment without `operation` and names `start_work_order` (`registry/machinery-configure.ts:143-165`) — see SLB-02. |

**Findings:** SLB-02 (Medium), SLB-01 (High, blocks the attachment-specific refuse path from a native call; see stage 4). **Regressions:** positive — `configure_machine(machineId=<loader>, attachmentId=<bucket machine id>, operation='construct')` stamps the pair and charges 0.5 h/4 km to a bound order; negative — binding the blade to a bucket-scoped construct order returns `IMPLEMENT_INCOMPATIBLE`.
