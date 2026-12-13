# Hive-water-stress forage-dearth farmer - agentic readiness audit

Source audit of one narrow environmental lens: a colony's daily water draw and a
drought-driven nectar dearth jointly cutting honey gain and colony health. Bee foraging
weather is covered elsewhere; this audit treats water as its own apiary resource.

**Overall verdict: PASS WITH FINDINGS.** The water reserve is a live persisted resource:
`consumeColonyWater` debits it every apiary tick, a dry reserve halves nectar gain, the
`manage_bees action=water` haul charges cash behind an idempotency key, and the apiary
view publishes `waterL`/`waterStressed` with an enabling tool. The defects are economic
teeth and consistency: water demand is a flat 1 L/tick regardless of heat or colony size,
the generic health recovery cancels the water health debit, and the implicit 4 L reserve is
not honoured by the refill or status paths.

## Technical vs economic result

- **Technical:** exposed, reachable and mutating. Findings: 0 High, 4 Medium, 3 Low, all
  source-verified.
- **Economic:** dehydration halves nectar flow and therefore honey kilograms; health and
  grade barely move. The hot-dry-versus-watered counterfactual is feasible by replaying
  the same seed with different water actions but is not pre-built, and runtime was
  **not re-probed**.

## Fixed setup

Seed 1 (as suggested), current ruleset, apiary-focused farm under hot dry conditions,
365-day horizon, read from source only. No live model provider, no dispatcher probe, no
game run.

## Index

| Document | Stage | Headline |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Orientation | Reserve and stress exposed with enabling tool; dearth only as a post-grace boolean; no heat-driven demand |
| [02-draw.md](02-draw.md) | Draw | 1 L/tick debited from persisted reserve; implicit 4 L default; flat demand ignores heat |
| [03-stress.md](03-stress.md) | Stress | Nectar factor is real; health debit is cancelled by the generic +1/tick recovery |
| [04-refill.md](04-refill.md) | Refill | Paid, idempotent per key; but starts from 0 not 4, can overcharge, and repeats with a new id |
| [05-profit.md](05-profit.md) | Profit | Halved honey gain is real; no pre-built hot-dry vs watered arm |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 7 findings: 4 Medium, 3 Low |
| [verification.md](verification.md) | Verification | What was checked, how, and what was not re-probed |

## Findings by severity

- Critical: 0
- High: 0
- Medium: 4 (HWS-01 health debit cancelled by recovery; HWS-02 implicit reserve not
  honoured by refill/status; HWS-03 refill overcharges past headroom; HWS-04 water demand
  ignores heat, drought and colony size)
- Low: 3 (HWS-05 dearth severity differs between tick and observation; HWS-06 no
  counterfactual arm; HWS-07 water draw is not exposed as remaining days)
