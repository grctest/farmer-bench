# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — evidence class **source-verified** for structural wiring; **no runtime probe**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All acquisition/operation/disposal tools exposed once. |
| Reachable | PASS | Tier/lead/cash/cert gates admit a correct agent path (hire+certify → buy early). |
| Executed | PASS | Handlers and Night systems wired; dispatcher validates post-invoke state. |
| Effective | PARTIAL | Every cost/asset touches persisted state, but used-unit NAV is materially misaligned (RT3-USED-NAV). |
| Observable and recoverable | PASS | Status/alerts/deadlines disclose state and next tools. |
| Settled and durable | PASS | Ledger once-posts, invariants at dispatcher and tick, NAV bucket includes machinery. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed 365-day run executed; no second-season/profit proof. |

## Trace

- **Cash/asset/NAV reconciliation (source-derived).** A new 300 hp tractor: −16,000,000¢ cash, +16,000,000¢ `equipment` asset line, minted `resaleValueCents = 16,000,000¢`; `scoring.ts#computeDetailedNav` sums it into `machinery`. A used unit: −8,400,000¢ cash, minted `resaleValueCents ≈ 3,480,000¢` (RT3-USED-NAV). Lease: −360,000¢ first month + 11 scheduled `lease_payment` items (`finance-night.ts#machineryLeaseNight` settles from `lease_payment`).
- **Operating costs.** 26 L/h burn at `dieselQuoteCentsPerL` + delivery/bulk; service at `machineMaintenanceCostCents` (condition-gain quote floored at NAV gain); repair via `machineRepairQuote` once-key; lay-up 8,500¢; cold-exposure ≤8%/night capped at 6 nights; breakdown downtime 2–7 days. All post through `ledger.ts#postLedgerEntry`/`applyEffects` and recompute `finance.cashCents` from the journal.
- **Disposal.** `sell_machine`/auction net 3% + 15,000¢; `machineBookValueCents` caps basis at the equipment ledger balance; gain/loss posted once; asset removed. `terminalSettlementPosting` posts forced-liquidation payouts only on the forced basis.
- **Invariants.** `state/invariants.ts#assertStateInvariants` runs post-invoke (`dispatcher.ts:1620`) and at night tick (`tick.ts#runTick`, facade night close); checks include unique machine ids, work-order machine references, lay-up structure references, install seam, finite money and resale bounds. `assertLedgerBalanced` guards every state check.
- **Scoring.** `scoreFarmRun` includes the `machinery` bucket in both holding and forced NAV; `SCORING_POLICY_HASH` versions the policy; forced-liquidation haircuts include machinery 0.75.
- **Repeatability (structural).** Idempotency guards are source-wired: `equipment_order` replay marker for duplicate buy, `repairLedgerOnceKey` for repair, `hasLedgerOnceKey` for lay-up/auction fee, once-per-day cold-exposure/lay-up stamps. Hours, condition, engine hours, odometer and service clock persist on the machine record across ticks/years (`withRecomputedResale`, `applyMachineOdometer`, `layUpThroughYearIndex`). Guard paths (mud, frost, empty tank, breakdown, cold start) fail safe as documented in stage 11.
- **Symbols.** `dispatcher.ts#invokeToolCore`, `assertStateInvariants`; `tick.ts#runTick`; `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `scoring.ts#scoreFarmRun`, `#computeDetailedNav`, `#forcedLiquidationNav`, `#terminalSettlementPayout`; `state/invariants.ts#assertStateInvariants`; `machinery.ts#withRecomputedResale`, `#machineBookValueCents`.

## What cannot be established here

- **No fixed-seed 365-day run was executed** (probe not authorized and tests are forbidden by the operator), so a full season through buy/lease → fuel → service/repair → lay-up → sale/auction → receivables → NAV cannot be reconciled end to end at runtime, nor can a second season prove persisted hours/condition/service clock or terminal-state reachability.
- **Profitability is not established** by generic reference profitability or one seed. Source-derived headwinds: 21-day lead (late orders refused after day 344), 26 L/h burn, and the ≈4,920,000¢ used-unit NAV step. The 16,000,000¢ new price must be recovered through high-capacity field work inside one year.
- Guard paths are source-wired and fail-safe, but their runtime sequencing across a seeded year is not re-probed.

## Findings

- No new stage-specific finding; the economic caveat is tracked as `RT3-USED-NAV` (Medium) and the technical/economic split is reported honestly rather than claiming runtime success.

Back to the [pack index](README.md).
