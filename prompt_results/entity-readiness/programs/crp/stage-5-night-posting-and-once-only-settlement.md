# Stage 5 — Night posting and once-only settlement

Verify `crpRentalNight` posts the CRP rental once per year under the annual cap with a breach path, rather than treating `postFsaArcPlc` as a CRP settlement authority.

## Evidence matrix

| Check | Source symbol | Observation | Evidence class |
|---|---|---|---|
| Night caller | `src/farmbench/engine/finance-system.ts` (`createFinanceSystem` → `crpRentalNight(next, ctx)`) | order 15 in the Night sequence, after grants and inspections | source-verified |
| Sweep trigger | `crpRentalNight`: `clock.day === crpPaymentDay() || clock.day === CRP_PAYMENT_DAY` | accepted days **200 and 275**; day 200 fires first | source-verified |
| Once-per-year guard | `crpPaidKey(yearIndex)` (`crp_paid:<n>`) + `crpPaidForYear(funds, yearIndex)` | short-circuits when the marker is set; `paidKey` is written only when `processedCount > 0` | source-verified |
| Per-parcel idempotency | `postLedgerEntry(..., onceKey: 'crp_paid:<year>:<parcel>')` | repeated posting for the same key is a no-op | source-verified |
| Annual cap | `remainingCapCents = 5_000_000`; `amount = min(remaining, crpAnnualPaymentCents(acres))` | shared across all enrolled parcels in the sweep | source-verified |
| Breach path — detection | `crpCoverCashCropBreached` | true when the parcel has a non-failed `cropStand` whose crop is not the single conforming cover mix | source-verified |
| Breach path — consequence | `crpRentalNight` breach branch | with an active lease: `applyLeaseClawback` (25,000¢ on `fines`, cash-backed, unused remainder to `accounts_payable` once per lease/year); without: `payOrAccrue(..., 'fines', 25000, onceKey 'settlement:crp-breach:<parcel>:<year>')`; notice `CRP_BREACH`; key removed from `applications` (unroll) | source-verified |
| Breach detection scope | same | snapshot-only: `cropStand === undefined` or `stage === 'failed'` ⇒ **no breach**; the persisted `crp_planting` violation is never consulted | source-verified |
| Leased parcel with no active `CRP_COVER` lease | `crpRentalNight` `if (parcel.tenure === 'leased' && activeLease === undefined) continue;` | silent skip, marker not set for that year, no notice | source-verified |
| `postFsaArcPlc` as CRP authority? | `postFsaArcPlc` filters `arc_plc:` only | **no**; it can never pay CRP | source-verified |
| Ledger accounts | `postLedgerEntry` debit `cash`, credit `gov_payments` | balanced; `finance.cashCents` refreshed from `accountBalanceCents(ledger,'cash')` | source-verified |
| Invariant | `assertProgramsState` | validates key shape + fund value finiteness; does not assert `crp_paid:<n> ∈ {0,1}` | source-verified |

## End-to-end trace

- **Public tool / action**: none (Night-only); outcomes surface via `get_programs` (`funds['crp_paid:<n>']`), the `CRP_BREACH` notice, `get_notices`, and the `crp_rental` deadline.
- **Registration / availability**: `crpRentalNight` is not a tool; it is wired only through `createFinanceSystem`.
- **Handler**: `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`.
- **Engine mutation**: ledger posting; `programsState.funds['crp_paid:<year>'] = 1`; `programsState.applications` filtered on breach; optional `applyLeaseClawback`; notices appended.
- **Scheduler / Night caller**: `createFinanceSystem` nightly pass.
- **Persisted state / invariants**: ledger, `programsState.funds`, `extendedSystems.compliance.violations` (written at planting), notices. State invariants pass (all fund values finite/non-negative; no duplicate application keys).
- **Observation / alert**: `CRP_BREACH` notice code mapped to enabling tool `enroll_crp` (`observe-alerts.ts:5644`); `crp_rental` named deadline (`observe-alerts.ts:1245`).
- **Ledger / NAV settlement**: cash + `gov_payments`, once per parcel-year via ledger once-key; NAV uses real cash.
- **Exact source symbols**: `crpRentalNight`, `crpPaidKey`, `crpPaidForYear`, `crpCoverCashCropBreached`, `applyLeaseClawback`, `postLedgerEntry`, `payOrAccrue`.

## Stage verdict

**Partially functional.** The once-per-year settlement exists and is doubly guarded (year marker + ledger once-key), the cap is enforced, and breaches have a real, ledger-consistent consequence (withheld rental, 25,000¢ fine or lease clawback, unenrolment notice). `postFsaArcPlc` is correctly not a CRP settlement authority.

Defects:

- The sweep actually fires on day 200 (legacy alias) although the advertised October sweep is 275 (CR-09).
- Breach detection is snapshot-only: a cash crop harvested (or failed) before the sweep leaves `cropStand` empty and the rental is paid anyway (CR-04).
- A leased CRP parcel whose lease lapsed is silently skipped with no notice or recovery path.
- The breach is priced twice — the Night fine plus the `crp_planting` inspection-lottery fine (CR-06).
