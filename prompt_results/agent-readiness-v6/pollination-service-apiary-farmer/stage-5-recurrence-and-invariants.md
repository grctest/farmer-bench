# Stage 5 — Recurrence and invariants

**Verdict:** Fully functional. One contract per year, bounded contract state and fresh offers survive ticks and the year boundary without double credit.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Contract invariant | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified | pass |
| One contract/year | `registry-apiary-contracts.ts:398-405` reserves per `yearIndex`; stale-offer remap `:331-360` | source-verified | pass |
| Idempotent settlement | `bees.ts` filters `status:'settled'` before posting | source-verified | pass |
| Fresh offers | `pollinationOffers` recomputes from current bloom stands and clock | source-verified | pass |

## Complete trace

- **Exposed / reachable / executed:** invariants run in state assertion chain; offers regenerate each year.
- **Effective:** a settled contract is not re-posted; new-year offers built from current stands; stale ids remap to fresh offers rather than double-paying.
- **Observable/recoverable:** `inspect_contracts` discloses status/settlement; stale-offer refusal non-destructive with `freshOfferId`.
- **Settled/durable:** contracts survive ticks/year; `assertApiaryContracts` bounds ids and colony reservations.
- **Repeatable/economical:** recurrence works mechanically; revenue direction fixed (F100-01 resolved), cancel recovery remains blocked (F100-02).
- No new finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `bees.ts` rent-out branch, `rentedHivesForField`, `cancel_contract`, `invokeApiaryTool`, `apiarySeams`. Historical stage analysis above is retained.
