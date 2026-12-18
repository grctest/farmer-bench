# Stage 12 — Economics, invariants and repeatability

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Reconcile a fixed-seed 365-day run through donations, standing effects and forgone sale revenue into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`; prove a second donation cycle keeps standing/inventory durable and guard paths fail safely. Report technical support and economic viability separately; do not infer outlet profitability from the scripted reference or one seed.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Partial | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Partial | source-verified — FB-M3 |
| Repeatable and economical | Not verifiable at runtime | no dispatcher probe |

## End-to-end trace

- **Public tool/action and schema.** `donate` product/cash branches; read-side `get_community`, `get_reputation`, `get_balance_sheet`, `get_nav_breakdown`.
- **Registration and availability predicate.** `donate` order 87 phase `M/A/E`; finance read tools phase `'*'`.
- **Handler.** Repeated product gifts each reduce lot quantity/value and add +8 standing (bounded by 100−points) with a unique transfer id per day/source (`deriveDonationTransferId`). Replaying the same id is refused. Cash gifts post a balanced `charity`/`cash` entry per call.
- **Engine mutation.** Inventory NAV falls by donated `valueCents` (`scoring.ts:771-779`); donated standing subtracted from priced standing (`scoring.ts:629-653`); no `crop_sales` revenue, no receivable, no second sale. Forgone sale revenue is only observable as the absent sale posting — the engine does not compute a counterfactual.
- **Scheduler/Night caller.** Night resets intake capacity; standing and receipts persist. No Night pass re-mints donated inventory or cash.
- **Persisted state and invariants.** `assertFoodBankIntake` (receipt shape, uniqueness, 10,000 bound), `assertCommunity` (standing 0..100), `assertReputation`, `assertStateInvariants` at commit/tick; `FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1,000` restored each Night.
- **Observation/alert.** `get_community` shows intake and receipts; `get_reputation` shows standing; `get_nav_breakdown` shows no donation revenue line.
- **Ledger/NAV settlement.** Product donation: `postLedgerEntry` not called; cash donation: one balanced entry. NAV neutral on donated standing; the donated lot's value leaves NAV with the inventory.
- **Exact source symbols.** `tools/registry/community.ts#donate`, `#commitDonation`; `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#collectRawSums`; `engine/state/invariants.ts#assertStateInvariants`; `invariants-community.ts#assertFoodBankIntake`; `finance/lifecycle-night.ts#communityComplaintsNight`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Donations reconcile to ledger/NAV without cash mint | source-verified | product branch no ledger call; NAV lot-based; standing neutralized | Confirmed |
| Inventory and NAV survive next tick/year with no revenue | source-verified | Night reset preserves receipts/standing; NAV reads remaining lots | Confirmed |
| Second cycle keeps standing/inventory durable | source-verified | bounded standing accumulation + persistent `FoodBankIntakeState` | Confirmed structurally |
| A 365-day run reaches terminal state without harness faults | not re-probed | fixed-seed dispatcher probe not authorized | Not verifiable |
| Receipts cannot break invariants over repeated cycles | source-derived arithmetic | unbounded append vs 10,000 bound | **FB-M3** |

## Findings

FB-M3 (Critical) — see [findings-and-fixes.md](findings-and-fixes.md). No economic profitability claim is made: source-only audit, no runtime probe, no seed-level counterfactual.

## Verdict

**Not verifiable at runtime.** Structurally the accounting is consistent and NAV-neutral; a 365-day no-fault run cannot be claimed without a dispatcher probe, and receipt overflow is a source-established crash path.
