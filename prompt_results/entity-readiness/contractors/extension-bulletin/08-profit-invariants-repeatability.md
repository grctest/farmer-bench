# Stage 8 - Profit, invariants and repeatability

Configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard` (canonical), horizon 365 days / 1,460 ticks. **No 365-day run was executed.** No runtime probe was authorized, so this stage reports source-derived bounds and explicitly marks profitability as not verifiable.

## Question

Reconcile a fixed-seed year of `extension_bulletin` reads through owner-hours and the decisions changed, repeat a second season to prove lag and persistence, and report technical support and economics separately.

## Evidence matrix

| Claim | Evidence class | Evidence | Status |
|---|---|---|---|
| Direct cash cost is zero | source-verified | `info-advice.ts` lines 488-498, 628-647 | Established |
| Owner-hour cost is 0.25 per read, charged to wellbeing and the info seam | source-verified | `chargeAdviceHours`; `adviceOwnerHoursToday` | Established |
| The owner-hour seam does not reset between days or years | source-verified | only `wellbeing.workedHoursToday` resets at Night (`labor-system.ts` line 423); no reset of `infoNetwork.adviceOwnerHoursToday` exists under `src/farmbench` | Established (EXT-02) |
| At most 64 reads are possible before permanent `NO_OPERATOR` | source-derived | `16 / 0.25 = 64`; cap check `info-advice.ts` line 500 | Established arithmetic, assuming the seam is not externally edited |
| The price signal can change a sale by at most 100 bps per referenced sale | source-verified | `ADVICE_SALE_PRICE_CAP_BPS` = 100; `adviceBoundedMultiplier` | Established |
| The signal is reusable and optional | source-verified | no consumption write; `markets-tool-sell-spot.ts` applies it only when passed | Established (EXT-03) |
| The published accuracy bounds the realized direction | source-verified | stage 3 arithmetic | Not established (EXT-04) |
| A second season proves lag and persistence | source-verified | year-bearing keys in `adviceRequestKeys` and `adviceRequestId`; `infoNotExpired` compares absolute days; but `adviceOwnerHoursToday` persists without reset | Lag/records persist; owner hours persist wrongly |
| Terminal state can be reached without harness faults | **not verifiable** | EXT-01 is a source-proven invariant throw on a documented same-day action | Cannot claim |

## Source-derived economic reconciliation (not a run result)

For one read of `extension_bulletin` on a market topic:

- Cash out: 0¢.
- Owner time out: 0.25 h (unpriced in the ledger; `OWNER_LABOR_COST_CENTS_PER_HOUR` = 0; it reduces schedulable owner capacity for that day through `wellbeing.workedHoursToday`).
- Deliverable: one bounded noisy observation at D+3, usable through D+6 as a `signalRef`; the immediate read is `decisionUsable: false`.
- Decision channel: `sell_spot` (and basis/HTA contract rails) can apply the signal; the price multiplier is capped at 100 bps and is applied only if the agent chooses.

The read is the strongest free advice band in the engine: `adviceQualityMultiplier` is 0.76 for extension versus 0.57 lender, 0.47 neighbour, 0.45 dealer, 0.5 analyst, 0.666 crop consultant (conflict-discounted) and 0.81 paid weather. Extension is therefore cheap in cash but not free in the only scarce resource it spends (owner hours), and its realized decision value depends on sale volume, which this audit cannot measure without a run. No claim of entity profitability is made; neither the generic reference-year profitability (all three published seeds are unprofitable, `lat.md/validity-evidence.md` line 11) nor a single seed would establish it.

## Full trace

- **Public tool/action and exact schema**: `get_advice`; consumers `sell_spot`, `sign_marketing_contract` (basis), `price_hta` (HTA), `createOperationWorkOrder` (frost, paid weather only).
- **Registration and availability predicate**: one entry, phase `*`.
- **Handler**: `infoAdviceToolEntries`.
- **Engine mutation**: `infoNetwork` records; `wellbeing.workedHoursToday`; no ledger entry for extension.
- **Scheduler/Night caller**: `advanceAdviceNight` in the finance Night composer; `advanceOwnerWellbeingTick` in the labor Night pass.
- **Persisted state and invariants**: see stage 6; `assertAdviceState` is the gate that throws on the EXT-01 duplicate id.
- **Observation/alert**: info slice and advice alerts.
- **Ledger/NAV settlement**: no direct NAV bucket for advice reads; the sale price effect is the only economic channel.
- **Exact source symbols**: `MAX_PENDING_ADVICE`, `MAX_DELIVERED_ADVICE_SIGNALS`, `ADVICE_SALE_PRICE_CAP_BPS`, `adviceSalePriceMultiplier`, `adviceQualityMultiplier`, `assertAdviceState`, `advanceAdviceNight`, `adviceOwnerHoursToday`.

## Verdict

- **Technical support**: Partially functional. The single-crop market read path is source-complete, but EXT-01 is a source-proven crash path, EXT-02 disables the source after 64 reads, and EXT-05 leaves non-market topics without a delayed artifact.
- **Economic result**: Not verifiable without a run. Source-derived: zero cash cost, 0.25 owner-hours per read, a 3-day lag, a 100 bps sale cap and a reusable optional multiplier (EXT-03); profit for the entity is not established.
- **Repeatability**: records and lag survive a year boundary by absolute-day comparison; the owner-hour counter survives it incorrectly. A second season cannot be claimed clean until EXT-02 is fixed.
