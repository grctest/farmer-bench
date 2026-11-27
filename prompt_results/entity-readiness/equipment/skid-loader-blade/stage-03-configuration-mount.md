# Stage 3 — Configuration and mount (`skid_loader_blade`)

**Stage verdict: Partially functional (source-verified; BLF-02).**

| Gate | Evidence |
|---|---|
| Tool/action | `configure_machine` (order 47.5, action `configure`, phase M/A/E) — `registry/machinery-configure.ts:28-36`. |
| Schema | Generated closed keys admit `machineId`, `attachmentId`, `operation`, `cropId`, `headerId`, `options` (`input-schema-fallbacks.json` key `configure_machine`). |
| Availability | Requires an owned power unit (`registry/machinery-configure.ts:39-49`). |
| Handler | Attachment resolved by machine id or catalog id (`:120-142`); loader/single-capability attachments require an explicit operation or live bound order (`:143-165`); `checkMachineConfigure` validates (`:229-249`); stamps `attachmentId` on machine and `configure` seam (`:508-554`). |
| Engine mutation | `checkMachineConfigure` computes 0.5 h switch and 4 km travel at 8 kph fallback (`machinery.ts:634,639,701-794`); switch charged to bound order + operator pay (`registry/machinery-configure.ts:584-647`). |
| Scheduler/Night | Bound order carries `switchHoursPending`/`totalDistanceKm`; scheduler consumes them. |
| State/invariants | Attachment id persisted per machine; no separate power requirement because catalog `mount: self_propelled`, `required_power_hp: null` (`equipment.json:468-470`). |
| Observation/alert | Status publishes `attachmentId`; configure rejection names `start_work_order`. |
| Ledger/NAV | Plain attach posts no cash; factory options post equipment/cash and raise basis. |
| Symbols | `machinery.ts#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`, `#checkMachineConfigure`; `registry/machinery-configure.ts:143-165,584-647`. |

**Evidence matrix:** 0.5 h / 8 kph — source-verified (`machinery.ts:775-790`; blade row `working_speed_kph: null` → fallback 8). Self-propelled/no hp gate — source-verified (`equipment.json:468-470`; hp gate only when `requiredPowerHp !== null`). Mismatched job refused — source-verified at engine (`machine-capability.ts:347-386`), but see BLF-01/BLF-02 for public reachability.

**Finding BLF-02 (Medium):** configure-before-bind is refused (`registry/machinery-configure.ts:143-165`). Fix: treat explicit `operation` as sufficient for loader attachments or document the two-step order. **Regressions:** positive — configure with `operation='construct'` stamps the blade and charges 0.5 h/4 km; negative — no operation and no bound order → `IMPLEMENT_INCOMPATIBLE`.
