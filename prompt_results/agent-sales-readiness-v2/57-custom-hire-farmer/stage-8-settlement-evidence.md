# Stage 8 — Settlement and evidence

Question: does a fixed-seed year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the probe established (`runtime-probed`, seed 1)

Every settled job moved real money and state (all observed through the
dispatcher, no direct state writes except the harvest evidence fixture):

| Probe step | Cash delta | Ledger / state effect |
|---|---|---|
| `RECORD_WITH_EVIDENCE_AND_FAKE_PRICE` | +7 500 | `cash` debit 7500, `fuel` 1000, `labor` 500, `custom_work` credit 9000; `extendedSystems.ancillary.incomeCents = 9000` |
| `RECORD_SAME_EVIDENCE_EVENING` | +4 500 | second posting for the same evidence, no once key |
| `RECORD_LATE_JOB` | −3 900 | `custom_work` credit 6000; `losses` debit 9900, `cash` credit 9900; contractor rep 50→35, neighbour standing 50→35 |
| `ACCEPT_CUSTOM_JOB_TILLAGE` | +1 230 | `custom_work` credit 9000, `contractor_expense` debit 7770; work order created; contractor rep 35→36, neighbour 50→51 |
| `SEASON_CAP_CLAMP` | +1 000 | season income clamped to exactly 4 000 000 |
| `END_STATE` | — | `custom_work` account balance 29 500, `losses` 9 900, season income 4 000 000 |

So custom-hire income is **not cosmetic**: it reaches cash, the `custom_work`
income account, the `losses` account, contractor reputation and neighbour
standing, and the accepted neighbour job produces a persisted work order and a
crew cost leg.

## Season envelope (derived, not a 365-day tick loop)

Per the operational cap on probe length, a full 365-day tick loop was not run;
the envelope is derived from the live constants and offer generator:

- Supply: 3 neighbour-authored offers per week (2 `farm` + 1 `coop` neighbour;
  `publishedCustomJobOffers`, `custom-job-market.ts:375-405`), each accept-once
  per year → 156 offers/season; plus at most 8 posted offers
  (`MAX_CUSTOM_OFFERS_PER_YEAR`). Each neighbour offer is 4000–5500 c × 2–4
  units (mid ≈ 14 250 c) → **~2.2 M cents max gross from neighbour demand**,
  below the 4 000 000-cent season ceiling.
- Demand is therefore phase-capped, not season-capped: max 6000 + 9000 + 4500 =
  19 500 c/day; a 365-day year could reach ~7.1 M if supply existed, so the
  4 M season ceiling is reachable only via the wage-only path (or the same-day
  replay hole in F57-01).
- `accept_custom_job` additionally requires real contractor crew capacity
  (`bookContractor`; probe showed `contractorCapacityPct: 84.6%`) and owner
  hours are shared across the day (`ownerHoursForState`, probe
  `ownerHoursUsed: 5` of budget 10).
- The sanctioned scripted-year artefacts already reflect the narrower reality:
  `docs/reference/scripted-year-baseline.json` records the `custom_hire`
  scenario as a **wage-only** 6000-cent cash flow
  (`record_ancillary_income({ offFarmHours: 1, wageCentsPerHour: 10_000 })` in
  `src/farmbench/runner/scripted.ts:922-932`), matching the CHANGELOG note that
  "sales `custom_hire` value flow changes to wage-only settlement".

## Gaps and findings

1. **High — same-day multi-phase replay.** A single completed harvest order is
   payable once per phase on the settlement day (up to 19 500 c) before the
   next day's `ALREADY_SETTLED` gate closes it. Probe:
   `RECORD_WITH_EVIDENCE_AND_FAKE_PRICE` (9000) followed by
   `RECORD_SAME_EVIDENCE_EVENING` (4500). F57-01.
2. **Not probed — no full 365-day loop.** The year-long accumulation, the
   seasonal cap under realistic multi-day demand, and the interaction with the
   contractor pool across 52 weeks are a **coverage blocker** for this slice:
   the probe ran 3 simulated days. The envelope above is derived, not measured.
3. **NAV has no custom-hire receivable.** Custom work settles cash immediately;
   there is no receivable or NAV component (unlike forward contracts), so there
   is nothing to read on the NAV side — that is consistent with the design, not
   a defect, but it means a sale cannot be "booked then collected".
4. **The year's offered demand is ~2.2 M against a 4 M ceiling** — the season
   guard is effectively inert for custom work; the phase caps are the real
   constraint (F57-02 in README index / finding list).
