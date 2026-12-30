# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable economically; technical loop source-verified with
defects.**
No fixed-seed 365-day public-dispatcher run was executed (no operator
authorization). The report therefore separates technical support from economic
viability and makes no profitability claim.

## Evidence matrix

| Requirement | Status | Basis | Source symbol | Class |
|---|---|---|---|---|
| Fixed-seed 365-day season reconciliation | Not re-probed | no dispatcher probe executed | — | — |
| Quote → booking → honour/penalty → locked cost → field outcome → NAV trace | Source-verified end to end | see stages 02–09 | `hire-contractor.ts`, `coop-system.ts`, `scoring.ts` | source-verified |
| Pool reseeding across seasons | Source-verified | pool draw keys on `yearIndex*365 + weekIndex*7` | `#contractorPoolCrewDays`, `#contractorBookedShare` | source-verified |
| Standing and quote history persist | Source-verified | standing is persisted; quotes are derived deterministically from seed/state (no stored history is promised) | `reputation.ts`, `contractor-capacity.ts` | source-verified |
| Tillage effect endures | Source-verified | field seam persists; daily `tillagePolicySettlement` decays residue gradually | `crop-operations.ts`, `tillage-policy.ts` | source-verified |
| Guard paths fail safely | Source-verified | peak starvation, no-till, wet field, 0%, wrong phase, cancel all return non-destructive codes | see stage 07 | source-verified |
| Invariants survive tick/year | Source-verified | `assertStateInvariants` at night; contractor booking invariants; state is fully serialisable | `invariants.ts`, `invariants-extra.ts` | source-verified |
| Economic viability | Not established | no seed run, no yield response model of this service | — | — |

## Source-derived arithmetic (no runtime probe)

- **Base cost.** `BASE_RATE_CENTS.till = 2500`¢/acre. A 100-acre field needs
  `ceil(100/10) = 10` crew-days. At neutral/empty demand the quote is 2500¢/acre →
  `$25/acre`, `$2,500` for 100 acres.
- **Peak cost.** At a booked share of 0.8, `contractorRate(2500, 20) =
  2500 × (1 + 1.5 × 0.64) = 4900`¢/acre. At the cap (booked share → 1),
  `2500 × 2.5 = 6250`¢/acre.
- **Pool shape.** Weekly till capacity is `round(30 × (0.85..1.15))`, i.e. 26–35
  crew-days. Peak-week demand is the Gaussian around week 5 with width 3; the
  farm's own bookings are added on top of the seeded share.
- **Formula band.** The cost of a 100-acre till hire therefore lies in
  `$2,500–$6,250` at the base/ceiling, plus the maximum 25% cancellation penalty
  (`$625–$1,562.50`) if never used.
- **Missing yield channel.** `plantingSeedbedFactor` gives up to
  `SEEDEBED_ESTABLISHMENT_BONUS_PCT = 0.08` on establishment for a same-year
  prepared seedbed. Because contractor till never sets `seedbedPrepared` (F-02),
  the return side is strictly weaker than an owned till pass with `depthCm`/
  `passes`, which matters for economic viability. No yield model was run to
  quantify this.
- **No impossibility found.** The 2500¢ reference and the seeded pool do not
  create a source-level impossibility; profitability is simply unproven.

## Repeatability

- **Pool reseeding.** `contractorPoolCrewDays` and `contractorBookedShare` take
  `yearIndex`, so a second season draws fresh seeded capacity.
- **Standing.** `state.reputation.counterparties.contractor.score` persists across
  ticks and years; `getCounterpartyReputation` reads it on the next booking.
- **Quote history.** Quotes are derived, not stored. The market surface always
  recomputes from the persisted clock/seed; the only stored contractor history is
  the booking rows (removed at settlement), notices, ledger and reputation.
- **Tillage effect.** Field state (`residueKgHa`, `compaction`, `soil`, weed and
  phosphorus, tillage stamps, lime) persists; `tillagePolicySettlement` applies a
  slow policy-driven decay.
- **Guards.** Every guard path returns the input state unchanged (or applies only
  the documented deferral/notice), so rebooking is possible after a refusal.

## Technical support vs economic result

- **Technical support:** the custom-tillage loop is wired end to end
  (discovery → quote → capacity → booking → real till → ledger → standing →
  observation). It is **partially functional** because of F-01 through F-06.
- **Economic viability:** **not established** by this source-only audit. A
  fixed-seed 365-day season run is required; one seed would still not prove
  profitability.
