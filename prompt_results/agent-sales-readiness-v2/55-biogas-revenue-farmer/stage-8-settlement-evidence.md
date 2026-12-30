# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in
cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the value flow is

`lat.md/enterprise-economics.md` (Diversified enterprises, Final energy
settlement guards) promises flat cash plus a separately published coproduct
inventory. There is no buyer, grade or receivable on this path: the only
settlement destinations are `cash` / `other_income`, `inventory` (digestate),
`structures` (resale value), `accounts_payable` (decommission liability) and
NAV through `computeNav`.

## Probe (`runtime-probed`, seed 1)

| Step | Cash | NAV |
|---|---|---|
| After buying 50 sheep (110 head) | 8,741,000 | 22,158,100 |
| `build_digester` | 6,741,000 | 21,158,100 (**−1,000,000**) |
| `settle_biogas_revenue` (day 1) | 7,737,700 (+996,700) | 22,157,000 (**+998,900**) |
| `retire_enterprise digester` | 8,737,700 (+1,000,000) | 22,157,000 (**0**) |
| Net over build → settle → retire | | **−1,100c** |

- Settlement at day 365 also returns `OK` with `cashDelta: 996,700`, so the
  year-end position is identical to a day-1 settlement (see the "no due-day"
  finding below).
- `settle_biogas_revenue` twice in one year → `ALREADY_SETTLED`.
- No buyer standing, reputation, receivable or contract term changes: the
  revenue is a pure cash leg.
- 8-tick persistence check (`runTick`, `createStandardSystems`): the digester
  stays installed, `lastSettledYearIndex` stays 0, the 1,100 kg digestate lot
  stays in inventory, and **no automatic settlement fires**; the probe took
  21,558 ms for 8 ticks (~2.5 s/tick).

## Blocker and gap

A full 365-day season is 1,460 ticks. At the measured ~2.5 s/tick that would
take roughly one hour, so the 1,460-tick loop was not executed; the probe caps
at 8 ticks and positions the clock at day 365 for the year-end settlement read.
The clock-positioned call exercises the same engine path (`settleBiogasRevenue`
has no day gate) and the same `computeNav` NAV read, but a multi-week weather
or mortality sequence that drops the herd below 100 head before settlement was
not exercised. That is the one runtime gap in this audit.

## Verdict

**The mechanic is real, not cosmetic — and not profitable in one season.**
Cash lands, NAV moves, the coproduct is inventoried, the resale share is paid
and the once-keys hold. But over a single 365-day season the digester is a
capital-destructive asset: build costs 2,000,000c, the season pays 1,000,000c
once, and exit returns 1,200,000c minus 200,000c decommission — a net −1,100c
NAV even with the digestate ignored, and −1,000,000c of NAV is lost at build
before any revenue arrives. There is no automatic year-end settlement: an agent
that forgets to call `settle_biogas_revenue` collects nothing, and no notice or
deadline prompts it.

## Fixes

1. Either raise `DIGESTER_ANNUAL_REVENUE_CENTS` / reduce `DIGESTER_CAPITAL_CENTS`
   or make the season able to settle the contract more than once (e.g. monthly
   or per-phase), so one 365-day run can reach a positive return.
2. Add a Night notice/alert when a digester has `lastSettledYearIndex !==
   clock.yearIndex` and day ≥ `settlementDueDay`, naming
   `settle_biogas_revenue`, mirroring the other deadline alerts in
   `src/farmbench/engine/observe-alerts.ts`.
3. Enforce the published `settlementDueDay` (or relabel it as an advisory
   target) so `get_enterprise_status` does not promise a deadline the engine
   does not check.
