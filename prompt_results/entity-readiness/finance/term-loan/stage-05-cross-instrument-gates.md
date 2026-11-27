# Stage 5 — Cross-instrument gates (`term loan`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `pledge_collateral`, `release_lien`, `pay_off_lien`, sale tools. |
| Engine | `lienSaleGuard`/`pledgedSaleAllowed` (`lender.ts:661-691`); 7 `LENDER_COVENANTS` including `insurance_maintained` (`:66-74`); thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢ (`:80-85`), day 306 (`:88`); `checkLenderCovenants` (`:795+`). |
| Scheduler/Night | `covenantsNight` evaluates against `computeNav(next).total`, rolls line, distress, counters (`:163-189`). |
| State/invariants | Pledge/lien/covenant markers on `programsState.applications`; unique loan ids. |
| Observation/alert | Sale refusals name `release_lien`/`pay_off_lien`; `get_lender_status` publishes package state. |
| Ledger/NAV | Breach remedies post penalties; scoring is lien-agnostic per `lat.md/scoring.md`. |
| Symbols | `lender.ts#lienSaleGuard/#COVENANT_THRESHOLDS/#checkLenderCovenants`; `finance/lending-night.ts#covenantsNight`. |

**Evidence matrix:** all published constants and live callers — source-verified; sale outlets across domains call the same guard — source-verified.

**No finding at this stage.** **Regressions:** positive — pledged collateral blocks a sale until release; negative — an unpledged loan payoff posts once with no covenant marker.
