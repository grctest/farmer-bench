# Stage 4 - Worst time to engage and freshness consequences

**Gate (Effective/recoverable):** advice freshness is enforced; a stale report cannot be relabelled fresh; a paid forecast does not override actual weather state; buying before a multi-day gap wastes the fee.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Freshness enforced on retained reads | `staleRead()` returns an expired read via `infoNotExpired`; `get_advice` with `adviceReadId`/`read_id` returns `STALE_ADVICE` with `expiresAt` and `enablingTool: get_advice` (`src/farmbench/tools/registry/info-advice.ts:213-231`, `:291-302`) | source-verified |
| Stale read cannot be relabelled fresh | Expiry is stored in `AdviceRead.expiresAt` at purchase (`:614-622`) and derived by `activeAdviceReads`/`infoNotExpired` (`src/farmbench/engine/info-state.ts:247-260`, `:337-345`); no handler argument writes `expiresAt` | source-verified |
| Delivered signal has a separate decision clock | `expiresAt` (read clock) and `signalExpiry` (decision clock) both derive from `dueAt + ADVICE_SIGNAL_FRESHNESS_DAYS=3` (`src/farmbench/engine/market-advice.ts:53-57`, `:314-352`, `:402-408`); `adviceSaleDecision` rejects expired signals with `STALE_ADVICE` (`:485-508`) | source-verified |
| Buying before a multi-day gap wastes the fee | Fee is charged on every distinct source/topic/day key (`:473-487`, `:628-647`); a read that expires before the work window cannot gate because gates filter `activeAdviceReads`/fresh delivered signals (`registry-work-orders.ts:987-1013`, `:1080-1092`) | source-verified |
| Paid forecast cannot override actual weather | The frost gate in `harvest_field` ignores caller forecasts and uses seeded truth (`src/farmbench/tools/registry-work-order-harvest.ts:512-540`); `adviceObservation` never publishes engine `truth` (`src/farmbench/engine/info-network.ts:459-467`) and the coarse band is derived from published parameters only (`:447-458`) | source-verified |
| Paid storm signal can still fail to warn | Gate requires `observation.value >= 1` on a noise-perturbed 0/1 truth (`registry-work-orders.ts:1041-1057`; `info-network.ts:442-446`); at fidelity 0.81 the rounded value falls below 1 for roughly 47% of the uniform noise range | source-verified |
| Free alternatives avoid the fee entirely | 0¢ sources skip the cash gate (`info-advice.ts:488-498`) and are not blocked by negative cash | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_advice` with `adviceReadId`/`read_id` for staleness checks and `signalRef` for delivered signals; both keys are in the closed schema (`info-advice.ts:252-254`).
- **Registration/availability predicate:** as stage 1.
- **Handler:** `staleRead` branch (`:291-302`), `signalRef` branch (`:303-344`).
- **Engine mutation:** none on a stale or unknown-signal read (returns unchanged `state`).
- **Scheduler/Night caller:** Night delivery of due signals (`market-advice.ts:355-482`).
- **Persisted state and invariants:** `expiresAt`/`signalExpiry` validated for market signals (`src/farmbench/engine/state/invariants-extra.ts:1483-1548`); weather signal state is **not** validated (see stage 13).
- **Observation/alert:** stale reads remain visible as `adviceAlerts` with a past-due message (`info-state.ts:298-303`).
- **Ledger/NAV settlement:** no charge on the stale/recover path.
- **Exact source symbols:** `staleRead`, `ADVICE_FRESHNESS_WARNING_DAYS`, `STALE_ADVICE`, `adviceSignalFresh`, `infoNotExpired`, `frostHarvestGate`.
- **Evidence class:** source-verified; no runtime probe.

## Assessment

**Partial.** Freshness is enforced on both the read and delivered-signal clocks, stale reports are rejected non-destructively, and paid advice cannot reveal or override engine truth. Two residual hazards remain: a true storm paid read can under-report (PW-H3), and a paid frost read can block harvest even when seeded weather is benign because its raw `minTempC` differs from the engine-authoritative frost check (stage 2, PW-H1).
