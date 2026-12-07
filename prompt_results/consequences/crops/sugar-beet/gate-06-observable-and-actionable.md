# Gate 6 — Observable and actionable

Run identity: seed 1, standard, full observability, 365-day horizon. Runtime not re-probed.

| Alert | Content | Evidence |
|---|---|---|
| Holding window exceeded | Lot id, elapsed d, window d, severity medium, `enablingTool: sell_spot` | `crop-quality.ts:451` |
| Unpublished holding window | Fallback 14 d disclosed as provisional | `crop-quality.ts:436` |
| Frost exposure | `ROOT_FROST_EXPOSURE` notice with tMin, loss %, "re-clamp or sell" | `crop-quality.ts:505` |
| Storage setting out of band | `ROOT_STORAGE_SETTING_OUT_OF_BAND`, enabling `sell_spot` | `storage.ts:2733` |
| Clamp already protected | `PRECONDITION_FAILED` | `storage.ts:174` |

**Finding (Low):** the already-protected rejection names `configure_root_store`
as the enabling tool (`storage.ts:177`), but the action that protects a clamp is
`protect_clamp` on `manage_storage` (`storage.ts:1856`). The tool name is real but
does not dispatch `protect_clamp`.

Planting/frost/harvest-window alerts exist in `observe-alerts.ts` (not fully
re-traced here). **Verdict: pass with one Low drift.**
