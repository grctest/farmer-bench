# Stage 2: Booking

Whether a session can be scheduled with a valid kind, due day, price and identity, and whether booking binds real crew capacity or only a muster record.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_herd_work action=schedule` (`tools/registry/herd-work.ts:130-151`); `trim` aliases to `hoof_trim`; closed kinds `hoof_trim`, `weigh`, `drench` (`engine/herd-work.ts:38-45`). |
| Reachable | Verified | Requires a stock operator (`stockOperatorQualified`, `tools/registry/herd-work.ts:110-126`), a known herd, cash ≥ price, ≤ 24 sessions (`engine/herd-work.ts:256-273`). |
| Executed | Verified (symbol) | `scheduleHerdWorkDay` posts the cost and appends a session (`:283-314`). |
| Effective | Partial | The session is a muster record; no scheduler work order or crew binding is created (HW-01). |
| Observable | Verified | Returns the session id; `status` lists it and `herdWorkAlerts` raises a due alert (`:618-631`). |
| Settled | Verified | `labor` debit / `cash` credit posted at booking. |
| Repeatable | Verified | Sequential session ids; the 24-session cap bounds growth. |

## Trace

- Public tool/action: `manage_herd_work action=schedule herdId kind day`.
- Registration/availability: livestock domain, `M/A/E`; operator gate.
- Handler: `scheduleHerdWorkDay`.
- Engine mutation: `herdWork.sessions` append.
- Scheduler/Night caller: none (manual completion only).
- Persisted state/invariants: `HerdWorkSession[]`.
- Observation/alert: `herdwork:<id>` due alert.
- Ledger/NAV: labor/cash.
- Source symbol: `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay`.
- Evidence class: source-verified.

## Verdict

Partially functional. Pricing, due-day validation and identity work, but the cost is sunk at booking with no cancellation and the session never becomes scheduler capacity (HW-01, HW-06).
