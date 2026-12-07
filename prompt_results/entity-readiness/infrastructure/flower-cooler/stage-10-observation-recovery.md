# Stage 10 - Observation and recovery

**Verdict: Partially functional.**

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Serviceability alert | `COOLING_REQUIRED` with spoilage readout - `observe-alerts.ts:2286-2303` (source-verified) |
| Capacity alert | `COOLER_FULL` with held/capacity bunches - `observe-alerts.ts:2305-2322` (source-verified) |
| Lot readout | Temperature/RH/grade per lot - `src/farmbench/tools/registry/observability.ts:280-316` (source-verified) |
| Non-destructive rejection | Gate returns state unchanged with code+data - `infrastructure-assets.ts:480-522`; `storage.ts:1317-1331` (source-verified) |
| Retry works | Holding a lot already in the cooler bypasses capacity and is idempotent - `storage.ts:1325-1336` (source-verified) |
| **Misleading next tool** | `resolveEnablingTool('hold_flowers')` -> `hold_produce` - `src/farmbench/engine/enabling-tool-aliases.ts:4`; alert text says "hold flowers with hold_produce" - `observe-alerts.ts:2293` (source-verified) |
| **Missing disclosure** | No nights-held or remaining-vase-life projection in the cooler alert; setpoints not in the alert payload - `observe-alerts.ts:2284-2322` (source-verified) |

## Trace

Alerts disclose serviceability and capacity with persisted-state basis. Recovery is
possible because failure blocks holding without consuming the lot. But the suggested
next tool for a flower lot is `hold_produce` (a fresh-produce holding tool,
`storage.ts:2507`), not `manage_storage` action `hold_flowers`. See F-C10.
