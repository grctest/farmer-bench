# Stage 02 — Build and head-count gate — biogas digester

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: refuse below 100 head with `SCALE_NOT_MET` + `buy_livestock` | `engine/diversified-enterprises.ts:912-924` |
| source-verified: power precondition `PRECONDITION_FAILED` + enabling tools | `engine/diversified-enterprises.ts:925-935`; `engine/power-system.ts:155-164` |
| source-verified: duplicate build `ALREADY_BUILT` | `engine/diversified-enterprises.ts:936-939` |
| source-verified: cash gate `INSUFFICIENT_FUNDS` with required/cash/annual figures | `engine/diversified-enterprises.ts:940-951` |
| source-verified: charge 2,000,000¢ once; NAV-bearing structure; cash recomputed from ledger | `engine/diversified-enterprises.ts:952-995` |

## Full implementation trace

**Public tool/action.** `build_digester` via `tools/registry/diversification.ts` (invoke near `:369`). No caller-supplied capital, head or price argument reaches the engine.

**Registration/availability.** Phase `M/A/E`; reachable only when phase open and herd/cash/power conditions are met. No hidden state.

**Handler → engine mutation.** Head is summed from `state.livestock`; failure branches return `ok:false` before any ledger write. On success `postLedgerEntry` debits `equipment` and credits `cash` for exactly `DIGESTER_CAPITAL_CENTS`, then `accountBalanceCents` recomputes cash. A `DigesterState` (`DIGESTER-<year>-1`) and a structure with `condition:100` / `resaleValueCents = round(capital × 0.6)` are added once.

**Scheduler/Night.** Delivery is immediate (no lead-time queue); subsequent ticks persist the structure and digester record.

**Persisted state/invariants.** `extendedSystems.diversified.digesters`, `structures`, `ledger`, `finance.cashCents`; state invariants bound structure condition and cash.

**Observation/alert.** `digesterStatus.installed/gateMet/headShortfall/enablingTool` discloses the gate (`diversification.ts:565-601`).

**Ledger/NAV/settlement.** One equipment↔cash posting; `navDeltaCents` published in result data; no second asset bucket counts the same structure.

## Conclusion

Build is gated, single-shot, non-destructive on rejection and state-derived. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
