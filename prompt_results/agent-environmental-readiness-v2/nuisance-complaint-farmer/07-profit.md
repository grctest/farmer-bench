# 7. Profit

## Scope

Does a fixed-seed 365-day year reward good neighbourship and punish complaints,
or are they cosmetic?

## What works (runtime-probed)

A 365-day, seed-1 comparison of a good-neighbour arm (all seven neighbours at
standing 95) against a complaint arm (a real causal-nuisance night every fifth
day plus filed complaints on every neighbour, until the 64-record ring fills)
prices the difference through the real `computeNav`:

| Checkpoint (same clock) | Good (95) | Complaint arm | Δ |
|---|---|---|---|
| Day 1 NAV | 22,263,700c | 22,137,700c | $1,260 |
| Day 90 NAV | 22,317,700c | 22,051,700c | $2,660 |
| Day 365 NAV | 22,371,700c | 22,105,700c | **$2,660** |
| Terminal standing | 95 × 7 | 0 × 7 | — |
| `standingCents` | +126,000c | −140,000c | $2,660 |

The day-365 spread is exactly the standing book: `(95 − 0) × 7 neighbours ×
$4/point = $2,660`. The complaint arm accumulated 448 complaint records and
never recovered; the good arm never lost a point.

Beyond the book, the same 1,000 kg hay sale returns 19,000c at standing 95 vs
17,000c at standing 0 ($20 per sale at the public `trade_with_neighbour` tool).
The runner's own deliberate counterfactual for this prompt
(`lifecycle-drivers-environmental.ts:1115`, `nuisance-complaint-farmer`,
careful 95 vs control 15) passes with a $2,800 NAV delta on the seed-1 opening
state (`environmentalLensCounterfactual(base, 'standing')`: careful
22,277,700c vs control 21,997,700c).

So the complaint chain is **not cosmetic**: complaints dock the NAV, the trade
price and the co-op premium band.

## What is broken or missing for an AI agent

1. **A full standard year cannot be run in this sandbox.** `endPhase` with the
   standard system set measured ~2.3 s per phase (40 phases = 90.8 s with
   validation, 75.1 s without) → ≈56 minutes for one 365-day arm. The probe
   therefore drove the real complaint night consumer and real `computeNav`
   across the 365-day calendar instead of the full engine tick. That is an
   environment limitation, not a game bug, but it means no full-season
   end-to-end run was executed.
2. **Random nuisance events are rare.** The five catalog community events carry
   annual probabilities 0.03–0.05 each (≈17% chance of any one in a year at
   seed 1), so a passive agent can easily finish a season with zero natural
   complaints. The loudest complaint source in practice is the causal night
   signal, which is driven by active operations (spills, erosion, night work,
   escapes) — so the "punishment" leg mostly depends on the agent's own
   behaviour.
3. **The net profit sign of a complaint is not always negative.** The same
   complaint that costs ~$4/point of standing NAV also lowers that neighbour's
   buy-price multiplier (cheaper diesel/inputs) and their lease-auction bid.
   Without a published net calculation an agent cannot optimise the community
   edge; the prompt's "reward good neighbourship" framing is only true for the
   NAV + sale-price channels.
4. **No complaint-kind profit differentiation** (stage 2/4): a noise complaint
   (5 pts) and a runoff complaint (7 pts) differ only in 2 points (~$8/neighbour
   of NAV) — no cleanup cost, no access change.
5. **The complaint arm in the probe is synthetic** (filed complaints + a causal
   nuisance night looped on the calendar); it does not demonstrate a live
   policy beating the engine's market and weather systems over a full year.

## Fixes / next step

- Run the full-season arms in an environment that can afford ~1 h per arm, or
  add a lightweight benchmark option that skips the competitor/climate systems
  when only the community lens is being exercised.
- Publish a one-line `communityEdgeCentsPerPoint` in the observation (book + sale
  + lease) so the profit sign of a complaint is legible.
- Consider scaling a complaint's standing debit by the event severity (stage 2)
  so the profit punishment is not a flat band per kind.

## Evidence

- `probes/probe-profit.seed1.out` — 365-day calendar comparison, terminal
  standings, compliant record count, hay sale delta, counterfactual lens, and
  the measured full-tick timing note.
- `probes/probe-standing.seed1.out` — $4/point conversion proof.
- `probes/probe-price-terms.seed1.out` — trade price table.
