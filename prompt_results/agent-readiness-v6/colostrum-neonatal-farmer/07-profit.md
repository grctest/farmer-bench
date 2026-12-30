# 07 — Profit

Compare timely, missed, poisoned and unassisted births through surviving
productive head, treatment cost, withdrawals, cash and NAV.

Evidence class: **source-verified arithmetic**. No fixed-seed run was executed, so
none of these numbers is a claim about an achieved 365-day outcome; they are the
engine's own published constants applied to a stated opening.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | the four decisions are all public actions (`give_colostrum`, `minerals`, `assist_birth`, `wean`) | registry — source-verified |
| Reachable | each requires the herd state that creates it (birth window, lot, due calving, age) | source-verified |
| Executed | each mutates real state; no caller-supplied economics | source-verified |
| Effective | survival → head; copper → vet cash + deaths; unassisted → calf/dam; weaning → premium | source-verified |
| Observable | `get_herd_status` / `get_observation` expose all outcomes | source-verified |
| Settled | ledger (vet/fee), NAV (head/value, weaned premium) | `postLedgerEntry`, `scoring.ts:896` |
| Repeatable | season-long via year rollover | source-verified |
| Economical (this persona) | **weak**: the colostrum window is free (CN-D); missed-window mortality is tiny; `lambing_prep` is pure cost (CN-Q) | source-verified |

## Comparison (beef cow-calf, 10-head herd, 1 newborn, `beef-calf` = 150,000 ¢/head)

| Case | Engine change | Direct cash | Value effect |
|---|---|---|---|
| **Timely colostrum** (day 0) | cover 1 → `neonatalMortality` 0 | **0** (CN-D: no ledger, no lot) | 0 |
| **Missed** (no feed, window age 0–2) | `0.02 × (1/11) × 3 nights` = `0.00545` expected head | 0 | ≈ 818 ¢ ≈ 0.55 % of one calf |
| **Copper: 1 kg `mineral-mix` to 20 sheep** | dose 8 mg/head, sev 0.16, 0 deaths, health −9.5, 28 d withdrawal | −20,000 ¢ vet | health/hair; 28-day sale lock |
| **Copper: 5 kg to 20 sheep** | dose 40 mg, sev 0.8, 3 deaths, 8 infected | −20,000 ¢ vet | ≈ 15 % flock + 28-day lock |
| **Copper: `sheep-mineral`** | clean | 0 (only lot price) | 0 |
| **Unassisted severe dysotcia** | `0.325` chance calf lost + dam −10; else dam −5 | 0 | ≈ 0.325 × 150,000 = 48,750 ¢ expected |
| **Jack (skill 1)** | loss if `draw < 0.3` | −3,000 ¢ | ≈ 3 % calf + dam health |
| **Vet** | never loses calf, no dam penalty | −12,000 ¢ | saves up to 48,750 ¢ |
| **Section** | never loses calf, dam −5 | −35,000 ¢ | **dominated by vet** |

## Reading

- The window is mechanically real but the **survival delta is small**: missing one
  calf's window costs ~0.55 % of a calf in expectation in a 10-head herd (less in
  larger herds since `newbornShare` divides by herd head). Because `give_colostrum`
  is **free and has no input cost**, the optimal play pays nothing to capture a
  ~818 ¢ expected gain — economically viable but trivial (CN-D is both an
  accounting hole and a missing pricing signal).
- Copper is the real money risk: the vet bill is charged from the first dose
  (`5,000 + 750×head`) and the 28-day withdrawal locks the sale outlet; the
  clean `sheep-mineral` path has no such cost. On individual detail the withdrawal
  lock is not seen by the product gate (CN-G) — a compliance leak, not a profit
  source.
- The `lambing_prep` 6,000 ¢ kit and the `section` 35,000 ¢ assist are pure cost
  with no engine effect (CN-Q; section is dominated by vet) — economically
  exploitable only in the sense that an agent can waste cash.
- `weanedHead` premium and the sale gate (`liveWeanedHead`,
  `weanedHerdNavCents`) are the only survival-to-cash path in the neonatal loop;
  they are implemented and settle through `scoring.ts`.

## Verdict impact

Technical support: partially functional. Economic result: **not re-probed**; the
source arithmetic shows the neonatal edge is cheap to capture (CN-D) and that the
largest leak is copper-related, gated by CN-G.
