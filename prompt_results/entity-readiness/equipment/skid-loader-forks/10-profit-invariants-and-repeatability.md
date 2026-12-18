# Stage 10 — Profit, invariants and repeatability

**Stage verdict: Not verifiable.** Evidence class: **source-verified** for structure/arithmetic; **runtime-probed: none**. Technical support and economics are reported separately. A fixed-seed 365-day dispatcher run was not performed (operator forbids tests and no probe was authorized), so no claim is made that a seeded path reaches terminal state or that the attachment is profitable on any seed.

## Technical support (source-verified)

The whole loop is source-wired: buy/lease → configure/switch → construct work order → capability/attachment gates → scheduler fuel/wear posting → Night wear/cold/service/lay-up/repair/resume → resale/auction → NAV, with observation and once-key idempotency at each settlement boundary. Persistence across a tick/phase/year is structural: condition, `engineHours`, `odometerKm`, `attachmentId`, `configure`, `resaleValueCents`, `fullConditionValueCents`, `laidUp`/`layUpYearIndex`, `leaseExpiry*`, `lastRepairKey` and `lastConstructWorkOrderId` are written into `state.machinery.machines`/`state.structures` and read by the next hook; `applyMachineOdometer` runs every phase (`machinery-system.ts:671`); `applyMachineLayUp`/`repossessExpiredLeases` run at Night (line 676–683); `completeReadyRepairs` resumes persisted paused order ids (line 1049–1097). `dispatcher.ts#invokeToolCore` calls `assertStateInvariants(nextState)` on every non-read post-invoke state (line 1618–1626), and `ledger.ts#assertLedgerBalanced` guards every state check, so unbalanced postings cannot persist. `scoring.ts#computeNav` sums `machine.resaleValueCents` separately per machine, so a second season starts from persisted hours/condition and therefore lower resale unless repaired — a second cycle is mechanically reachable but its economics are not evidenced here.

## Economics (source-derived arithmetic, not a profitable seed)

- **Acquisition to NAV.** New forks: pay 165,000¢, mint condition 100/h 0, `resaleValueCents = 165,000`. Used forks: pay 82,500¢, mint condition 58/h 2000 with full basis 165,000, giving `resale = round(165000 × 0.58 × (1 − 0.4 − 0.1) × 0.75) = 35,888¢` (~43.5% of cash paid; ~46,612¢ NAV vanishes at purchase). This is FRK-USED-NAV. Lease: 4,400¢/month × 12 = 52,800¢/yr, `resaleValueCents: 0`, `fullConditionValueCents: 52,800` — no equity, so leasing cannot lose principal but cannot build NAV either.
- **Construction value delivered.** A completed construct order restores exactly `CONSTRUCT_CONDITION_GAIN_PCT = 10` condition points to a structure/infrastructure asset (`applyStructureConstruction`, `applyInfrastructureConstruction`), independent of hours worked, load, fuel burn or attachment. For a structure with full resale basis `B`, the NAV uplift is `round(B × 0.10)` (capped so resale never falls) and `sell_structure` can realize `auctionSettlement(gross)` = gross − 3% − 15,000¢. There is **no direct cash revenue** from construct completion. A single order can restore up to 10 points; there is no priced per-hour construct rate, so "construction value delivered per dollar of attachment cost" is not computable from source alone. FRK-CONSTRUCT-GAIN (Critical) records that the gain is flat.
- **Break-even is not established.** Even a new unit at 165,000¢ needs enough condition-10 jobs on high-basis structures to cover price, 5 L/h fuel, service/repair quotes and the 15,000¢ transport per sale; no published budget or counterfactual lens prices forks-driven construct work. The reference-year artifacts in `docs/reference/scripted-year-baseline.json` are generic persona lenses on seed 3, not a forks entity, and are not proof of entity profitability (committed-artifact only). FRK-03 (Medium) stands: economics not evidenced.

## Invariants and repeatability checks (source-verified, not run)

| Check | Source | Result |
|---|---|---|
| Ledger balanced on every posting | `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; used by buy/lease/sell/repair/lay-up | wired; not executed |
| Post-invoke state invariants | `dispatcher.ts#invokeToolCore:1620` | wired; not executed |
| Resale recomputed on stable basis | `machinery.ts#withRecomputedResale`, `fullConditionValueCents` | wired; prevents NAV compounding from low condition |
| Construct idempotency | `lastConstructWorkOrderId` in structure/asset records | wired; replay adds 0 |
| Repair idempotency | `lastRepairKey`/`lastRepairTick`, `postOnceKeyedLedgerEntry` | wired; replay posts no cash twice |
| Auction relist fee once | failed-sale once-key in `settle_machine_auction` | wired; relist free |
| Machine id uniqueness | `nextMachineId` + `DUPLICATE_MACHINE` | wired; caller id ignored |
| Cross-year persistence | hours/odometer/condition/lay-up/lease stamps read at Night | wired; not executed |

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all stage tools provider-visible |
| Reachable | PASS | gates state-derived and recorded |
| Executed | PASS (static) | handlers and Night callers located; runtime not re-probed |
| Effective | PARTIAL | real condition/resale/NAV effects; flat gain and used-basis loss |
| Observable and recoverable | PASS | status, notices, enabling tools |
| Settled and durable | PASS (static) | once-keys, balanced ledger, invariants wired |
| Repeatable and economical | NOT VERIFIED / NOT ESTABLISHED | no fixed-seed run; no priced forks construct economics |

## Trace

buy/lease → configure → construct order → scheduler/Night effects → resale/auction → `computeNav` machinery bucket → next-season opening state. Evidence class: **source-verified** (wiring + arithmetic), **committed-artifact** (reference-year artifact, not entity proof), **runtime-probed: none**.

Back to the [pack index](README.md).
