# Stage 12 — Economics, invariants and repeatability

**Verdict: Not verifiable.** Source arithmetic proves a double credit; no fixed-seed 365-day dispatcher run was executed, so no terminal NAV or profitability claim is made.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| Equity, calls, patronage, premiums and penalties reconcile into `postLedgerEntry` | source-verified (partial) | All legs post balanced entries (`community.ts:232-268`, `coop-system.ts:105-151,185-204`, `finance.ts:1225-1237,1316-1328`, `transfers-night.ts:62-103`) | Settled / partial |
| Patronage credits once | source-verified (false) | Delivery + day-365 Night both credit `coop.equityCents`, `cashPatronageCents`, `cash` and `coop_equity` for the same bushels | Settled / fail (OB-CR-01) |
| `scoreFarmRun` includes relevant co-op assets/liabilities | source-verified | `defaultPricers.coopEquity` (`scoring.ts:150-151`), `assembleNav` coop bucket (`:559`), cash from ledger (`accountBalance`) | Settled / pass |
| `assertStateInvariants` protects co-op state across tick/phase/year | source-verified (false) | `state/invariants.ts:89-...` has no coop assertion; `assertLedgerBalanced` checks entry balance only | Settled / fail |
| Second season keeps standing, equity and call history durable | source-verified (structural) / runtime not re-probed | `coop` and `marketSalePaths` are persisted state fields (`state/types.ts:238-244`); `patronageNight` gates on `lastPatronageYearIndex` (`transfers-night.ts:53`); failure key uses year (`coop-system.ts:167`) | Repeatable / not runtime-probed |
| Fixed-seed 365-day run reaches terminal state | not re-probed | No dispatcher probe authorized; published reference artifact is committed-artifact only | Not verifiable |
| Technical support and economic viability separated | source-verified | Technical: loops exist as described above. Economic: double patronage inflates NAV; no seed measurement performed | Split verdict |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `join_coop`, `schedule_coop_capital_call`/`coop_capital_call`, `deliver_to_coop`, `record_coop_failure`, `leave_coop`, `get_coop_equity`, `get_upcoming_obligations`. Persona seed 1, standard ruleset, 365-day horizon.
2. **Registration/availability predicate.** Single registrations (`registry.ts:434`), phase `M/A/E`, no membership gate in registry.
3. **Handler.** Handlers described in stages 4–9; each posts balanced ledger entries on success.
4. **Engine mutation.** `coop.equityCents` accumulates from four sources (join, immediate call, Night call, delivery patronage) plus Night patronage; `cashPatronageCents` from two sources.
5. **Scheduler/Night caller.** `settlementSweepsNight` (`lending-night.ts:103-104`) and `patronageNight` (finance-system composition, day 365); `applyDeliveryWindowMisses` tick system; `runTick` (`engine/tick.ts`) advances 1460 ticks/year.
6. **Persisted state + invariants.** `coop`, `scheduled`, `programsState`, `ledger`, `notices`, `marketSalePaths`. `assertStateInvariants` (`state/invariants.ts#assertStateInvariants`) runs on persisted reads (`code-quality-improvements.md` documents this seam) but has no co-op check.
7. **Observation/alert.** Notices `COOP_CAPITAL_CALL`, `COOP_CAPITAL_CALL_DEFERRED`, `COOP_PATRONAGE`, `COOP_FAILURE`, `DELIVERY_WINDOW_MISSED`; `get_coop_equity`, observation co-op block.
8. **Ledger/NAV settlement.** `cash` recomputed from ledger after each posting; NAV adds haircut co-op equity and cash (`scoring.ts:150-151,559`). Double patronage raises both.
9. **Exact source symbols.** `engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`, `engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#assembleNav`, `engine/state/invariants.ts#assertStateInvariants`, `engine/tick.ts#runTick`, `engine/coop-system.ts#settleDueCoopCapitalCalls`, `engine/finance/transfers-night.ts#patronageNight`.
10. **Evidence class.** Source-verified for structure and double-credit arithmetic; all runtime outcomes explicitly not re-probed.

## Stage conclusion

Technical support is partial: the loops post balanced entries and the score includes co-op equity. Economic viability cannot be established here, and source arithmetic proves that one delivered volume is patronized twice, so any measured NAV would be inflated until OB-CR-01 is fixed.
