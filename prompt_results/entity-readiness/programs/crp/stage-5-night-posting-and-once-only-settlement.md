# Stage 5 — Night posting and once-only settlement (`crp`)

**Verdict: Partial.** The rental posts once per year from a calibrated rate under a cross-parcel annual cap, with a once marker, balanced ledger entry and a breach fine/clawback path. However, breach detection reads only a live `cropStand` and ignores a cash crop already harvested before the sweep, so the advertised withholding can be evaded.

Evidence frame: seed `1`, `standard`, default opening, 365-day horizon (recorded, not executed). All current claims are **source-verified**; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `crpRentalNight` wired into Night composer | `engine/finance-system.ts#createFinanceSystem:177`; system built at `engine/systems.ts:205` | source-verified | Pass |
| Sweep day 275 with legacy alias 200 | `transfers-night.ts#crpPaymentDay:328-330`, `#crpRentalNight:360`; `calibrated-finance.ts:392-399` | source-verified | Pass |
| Once-per-year marker `crp_paid:<year>` | `programs.ts#crpPaidKey:246-251`, `#crpPaidForYear:253-258`; `transfers-night.ts:358-359,464-470` | source-verified | Pass |
| Ledger posts once per parcel with balanced cash/gov_payments | `transfers-night.ts:420-451` (`postLedgerEntry` once key `${paidKey}:${parcelId}`) | source-verified | Pass |
| Cross-parcel annual cap 5,000,000c | `transfers-night.ts:365,420-425`; `calibrated-finance.ts:361` | source-verified | Pass |
| Leased enrolled parcel needs active `CRP_COVER` lease | `transfers-night.ts:372-378`; stamped in `leases.ts:2224-2242` | source-verified | Pass |
| Breach: withhold, 25,000c fine/clawback, unenroll, notice | `transfers-night.ts#crpCoverCashCropBreached:338-346`, `379-419`, `453-463`; `programs.ts#crpConservationConflict:265-284` | source-verified | Partial — **CRP-01** |
| Breach authority sees harvested / failed cash crop | `transfers-night.ts:340-345` requires `field.cropStand !== undefined` and non-`failed`; grain harvest clears stand at `crop-completion-harvest.ts:453`; zone harvest `crop-zones.ts:1476` | source-verified | **Fail (CRP-01)** |
| Persisted `crp_planting` violation withholds rental | `registry-work-order-planting.ts:901-909` records it; `compliance-night.ts#inspectionLotteryNight:36-61` prices it only on a 10% inspection draw | source-verified | **Fail (CRP-01)** |
| No CRP cash through `postFsaArcPlc` | `programs.ts#postFsaArcPlc:1515-1530`; `lending-night.ts:129` | source-verified | Pass |

## Complete trace

- **Exposed** — no agent tool calls `crpRentalNight`; it is an internal Night subsystem. Public read of the outcome is via `get_programs` funds/deadlines and the ledger/`get_nav_breakdown`. `source-verified`.
- **Reachable** — `createFinanceSystem` is included in the default systems list (`systems.ts:205`) and the composer calls `crpRentalNight` on every Night tick (`finance-system.ts:177`), so a correct agent that enrolls before day 275 (or 200) reaches it. `source-verified`.
- **Executed** — on the sweep day the helper: (1) returns early if `crp_paid:<year>` is set (`358-359`); (2) filters `crp:` applications (`361-363`); (3) initialises a per-year cap (`365`); (4) for each parcel, resolves the state parcel/lease and skips missing or unleased cases (`368-378`); (5) derives breach from the live stand (`379`); (6) on breach applies lease clawback or a once-keyed 25,000c fine, unenrolls and emits `NOTICE-CRP-BREACH-...` (`380-419`); (7) otherwise posts the capped amount as cash debit / `gov_payments` credit with a per-parcel once key (`420-451`); (8) removes breached markers and stamps `crp_paid:<year>=1` (`453-470`). `source-verified`.
- **Effective** — cash and NAV move by exactly the posted amount; a breached standing cash crop withholds and unenrolls. A cash crop already harvested (or whose stand failed) before the sweep is invisible to the breach predicate and the rental posts anyway. `source-verified`.
- **Observable and recoverable** — breach emits a `CRP_BREACH` notice (`transfers-night.ts:409-415`, sentence mapping `observe-alerts.ts:4480`); the `crp_planting` violation surfaces through compliance notices. The once marker is exposed only as a raw `funds` map entry (stage 7, CRP-06). `source-verified`.
- **Settled and durable** — the per-parcel ledger once key and the farm-year marker both survive ticks; invariants validate `funds` values (`invariants-extra.ts:2009-2019`). `source-verified`.
- **Repeatable and economical** — a new year index yields a fresh marker, so annual repeats work; the crop-year economics are stage 8's open question. `source-verified` / `not verifiable`.

## Findings at this stage

- **CRP-01 (High)** — harvested/failed cash crop evades CRP breach withholding despite a recorded `crp_planting` violation; economically exploitable and a major compliance gap.
- **CRP-05 (Medium)** — once marker is stamped even with zero enrollees on the sweep day, so enrolling after the sweep silently forfeits the year's rental (timing/disclosure).
- **CRP-09 (Low)** — `enroll_crp` description claims planting is blocked; source shows free will plus reactive violation.

## Resolved since prior audit

- Prompt note "CRP cash posts once at Night under the calibrated band" — **confirmed current** (`transfers-night.ts:358-359,420-451`, `calibrated-finance.ts:416-422`). Do not re-report the once-only posting itself as open.
- Prompt caveat "once-guard readout" — re-verified: the guard exists in state (`crp_paid:<year>`), but no typed readout publishes it; re-registered as CRP-06 (Low), not a settlement defect.
- `apply_grant` CRP `UNSUPPORTED` with `enrollingTool: enroll_crp` remains the intentional parcel-scoped redirect (`tools/registry/programs.ts:520-543`) — `source-verified`, not re-reported.
