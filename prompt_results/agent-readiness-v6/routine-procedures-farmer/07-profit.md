# Stage 7 — Profit

Verdict: **Not verifiable** (source-only; no seed run executed). Technical and
economic results are separate per prompt §6.

## Evidence matrix

| Arm | Fee (per head × head) | Health / welfare effect | Sale effect | File:symbol | Class |
|---|---|---|---|---|---|
| Skilled clean | dehorn 2200 / castrate 1800 / tag 600 / hoof 1400 / dental 900 (×head) | health +delta (tag 0); score 0.5+0.05/record | multiplier 0.97+score×0.06 (≤+0.3% for first clean) on 2 outlets | `routine-husbandry.ts:39-102,259-262`; `livestock-welfare.ts:234-240` | Source arithmetic |
| Under-skilled / unqualified | 0 (rejected pre-posting) | none | none | `routine-husbandry.ts:236-244` | Guard ✓ |
| Repeated (same day) | 0 (rejected) | none | none | `registry-livestock-husbandry.ts:1376-1392` | Guard ✓ |
| Skipped | 0 | score stays 0.5 → multiplier 1.00, welfare points 0 | neutral | `routine-husbandry.ts:187-196` | Baseline |
| Complicated | +50% of base | net health −4/−5; score −0.12/complication | multiplier down to 0.97 floor region; 14d withdrawal blocks sale | `routine-husbandry.ts:274-300`; `livestock-welfare.ts:238-240` | Downside priced |

## Trace (source arithmetic only)

- Break-even scale: first clean record lifts the sale multiplier from 1.000
  (no records, score 0.5) to 1.003. On those two outlets the price gain is
  0.3% of per-head price; the fee is the full per-head table price.
  `tag_id` (600c/head, welfareDelta 0, complication 1%) monetises only
  through that 0.3% and welfare points rounding to 0
  (`round((0.55−0.5)×6)=0`) — source arithmetic shows tag fees cannot be
  justified by the traced price/welfare legs alone at any plausible
  per-head price the audit can verify; no catalog price was traced, so no
  numeric profitability claim is made.
- Owner-operator path pays no wage (stage 2), so the persona’s cheapest arm
  is owner-performed clean procedures; hired-hand arms add training/exam
  costs (`train_worker`, 6000c exams) with no traced wage benefit to the
  procedure itself.
- Complication expected cost is seeded and bounded (rates stage 3); a
  complicated case also blocks sale for 14 days (stage 5), whose opportunity
  cost is unpriced in any traced symbol.
- Reference profitability (`README.md:3`, scripted driver unprofitable
  seeds 1–3) does not transfer to this persona (prompt §2).

## Separate results

- **Technical support:** Partially functional (stages 1–6).
- **Economic viability:** Not verifiable; traced legs suggest fees dominate
  the bounded premium for low-delta procedures, but no 365-day run or
  catalog-price trace establishes persona profit or loss.
