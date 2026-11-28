# Stage 5 — Recurrence and invariants

**Verdict:** Fully functional. One contract per year, bounded contract state and fresh offers survive ticks and the year boundary without double credit.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Contract invariant | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified | pass |
| One contract/year | `registry-apiary-contracts.ts:398-405` reserves per `yearIndex`; stale offer remap :331-360 | source-verified | pass |
| Idempotent settlement | `bees.ts` filters `status:'settled'` before posting (:1613-1618) | source-verified | pass |
| Fresh offers | `pollinationOffers` recomputes from current bloom stands and `clock.yearIndex` | source-verified | pass |

## Complete trace

- **Exposed / reachable / executed:** invariants run in the state assertion chain; offers regenerate each year.
- **Effective:** a settled contract is not re-posted; new-year offers are built from current stands; stale ids remap to fresh offers rather than double-paying.
- **Observable/recoverable:** `inspect_contracts` discloses status/settlement; stale-offer refusal is non-destructive with `freshOfferId`.
- **Settled/durable:** contracts survive ticks/year; `assertApiaryContracts` bounds ids and colony reservations.
- **Repeatable/economical:** recurrence works mechanically; the economic direction defect is F100-01 and the cancel-recovery defect is F100-02.
- No new finding in this stage.
