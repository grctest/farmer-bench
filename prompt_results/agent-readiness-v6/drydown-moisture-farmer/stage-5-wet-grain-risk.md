# Stage 5 — Wet-grain risk

`advanceWetHoldingClocks`, `mycotoxinRiskIndex`, `siloHeatingRisk`, bin preparation/mixing, Night shrink through `createMarketSystem`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | surfaced via `get_storage_status` |
| Reachable | pass | Night pass |
| Executed | pass | `advanceWetHoldingClocks` (`storage-logistics.ts:788`); `mycotoxinRiskIndex` (`drying.ts:918`); `siloHeatingRisk` imported by `drying.ts:33` |
| Effective | pass | `grainNightShrinkLoss` (`drying.ts:388`) posts shrink once |
| Observable/recoverable | pass | warm/wet warnings precede loss; `binEntryAllowed` (`bin-entry.ts:162`) |
| Settled/durable | pass | shrink persisted; dried lot not billed elevator drying again (grade/moisture carried) |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: read via storage status.
- Registration/availability: n/a.
- Handler: `createMarketSystem` night pass.
- Engine mutation: lot quantity/value shrink.
- Scheduler/Night caller: `market-system.ts`.
- Persisted state/invariants: wet-holding clocks, risk index.
- Observation/alert: storage status risk fields.
- Ledger/NAV: shrink reduces NAV.
- Source symbols: `advanceWetHoldingClocks` `storage-logistics.ts:788`; `grainNightShrinkLoss` `drying.ts:388`.
- Evidence class: source-verified.

Verdict: **Fully functional** (source-verified).
