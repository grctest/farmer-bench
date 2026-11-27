# Stage 3 — Configuration and mount (`skid_loader_forks`)

**Stage verdict: Partially functional (source-verified; FRK-02).**

| Gate | Evidence |
|---|---|
| Tool/action | `configure_machine` (order 47.5, action `configure`, phase M/A/E) — `registry/machinery-configure.ts:28-36`. |
| Schema | Generated closed keys admit `machineId`, `attachmentId`, `operation`, `cropId`, `headerId`, `options`. |
| Availability | Requires owned power unit (`registry/machinery-configure.ts:39-49`). |
| Handler | Resolves attachment by machine/catalog id (`:120-142`); refuses loader attachment without operation/live order (`:143-165`); validates via `checkMachineConfigure` (`:229-249`); stamps attachment on machine and `configure` seam (`:508-554`). |
| Engine mutation | 0.5 h switch / 4 km at 8 kph fallback (`machinery.ts:634,639,701-794`); charged to bound order and worker pay (`registry/machinery-configure.ts:584-647`). |
| Scheduler/Night | Bound order receives `switchHoursPending` and extra distance. |
| State/invariants | `mount: self_propelled`, `required_power_hp: null` (`equipment.json:497-499`) → no hp gate; attachment id persisted. |
| Observation/alert | Status publishes `attachmentId`; refusal names `start_work_order`. |
| Ledger/NAV | Plain attach posts no cash; options post equipment/cash. |
| Symbols | `machinery.ts#ATTACH_SWITCH_HOURS/#SWITCH_TRAVEL_KMH/#checkMachineConfigure`; `registry/machinery-configure.ts:143-165,584-647`. |

**Evidence matrix:** switch constants — source-verified (`machinery.ts:775-790`; forks `working_speed_kph: null` → fallback 8); self-propelled/no power requirement — source-verified; different-attachment job refused at engine — source-verified (`machine-capability.ts:347-386`), public path blocked by FRK-01.

**Finding FRK-02 (Medium):** configure-before-bind refused (`registry/machinery-configure.ts:143-165`). Fix: accept explicit `operation` for loader attachments or document the ordering. **Regressions:** positive — configure with `operation='construct'` stamps forks and charges 0.5 h/4 km; negative — no operation/order → `IMPLEMENT_INCOMPATIBLE`.
