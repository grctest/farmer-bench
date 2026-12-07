# Stage 3 — Reserves

Trace `manage_livestock action=reserves`, feed and water top-ups, quality reports,
freeze effects and nominal stored-feed valuation.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `reserves` action (`registry-livestock-depth.ts:214`); `manage_livestock` in registry |
| Reachable | Pass (source) | Herd id + action |
| Executed | Pass (source) | `reserveQualityReport` (`livestock-reserves.ts:297`) |
| Effective | Pass (source) | Usable feed/water discount by quality and freeze |
| Observable/recoverable | Pass (source) | Days remaining, freeze fraction (`waterFreezeFraction`, 102) |
| Settled/durable | Pass (source) | Reserves persisted on herd |
| Repeatable/economical | Not re-probed | `NOMINAL_FEED_VALUE_CENTS_PER_KG` valuation not measured |

## Trace

- **Tool/schema.** `manage_livestock` `action=reserves` with herd id and
  feed/water quantities (handler at `registry-livestock-depth.ts:214`).
- **Handler.** `reserveQualityReport` computes usable kg/L from quantity, value
  and quality; `reserveCoverageDays` / `reserveCoverageDaysForHerd`
  (`livestock-reserves.ts:274,288`) project cover.
- **Engine mutation.** Top-up adds to `feedReserveKg`/`waterReserveL` and posts
  inventory consumption in the handler.
- **Scheduler/Night caller.** Livestock Night consumes reserves.
- **Persisted state/invariants.** Herd reserve fields; feed lot inventory.
- **Observation/alert.** `reserveAlerts` (`livestock-reserves.ts:819`).
- **Ledger/NAV.** `NOMINAL_FEED_VALUE_CENTS_PER_KG` values stored feed; actual
  lot cost is the ledger basis.
- **Source symbols.** `reserveQualityReport`, `reserveCoverageDays`,
  `waterFreezeFraction`, `NOMINAL_FEED_VALUE_CENTS_PER_KG`.
- **Evidence class.** source-verified.

## Notes

Freeze reduces usable water (`waterFreezeFraction`), so winter top-ups matter. The
nominal feed valuation is a book figure; whether it agrees with the inventory lot
cost was not re-probed. Stage verdict: **implemented, runtime not re-probed.**
