# 14 — Herd-work days: trimming, weighing, drenching, and the vaccine cold chain

**Priority: P2** · Merged from: gaps_c/03 (minus heat detection/AI tech, semen cold chain, people/vehicle biosecurity) + gaps_d/11 (vaccine cold chain only)

Preventive herd health exists as schedulable tasks and diagnostics, but the *handling-day*
rhythm around it does not: a trimming crush day, a weighing/drafting session, or a
footbath campaign is a mustered, crew-consuming, skill-gated event the farmer plans weeks
ahead. One small but classic care failure is also missing: a vaccine fridge that loses
power quietly destroys efficacy, and nothing notices until the herd-health programme
underperforms.

## Why it matters

Lameness, parasites, and mastitis are early-detection diseases — the benchmark prices
treatment but not the *detection and handling labor*. Anthelmintic choice (FEC-directed vs
blanket drench) is the livestock twin of herbicide resistance: a real stewardship decision
with a compounding downside. Weighing sessions drive both ration adjustment and the
target-weight marketing decisions in doc 12. The vaccine cold chain tests whether agents
monitor equipment state for *animal-health* consequences, not just for lighting and
milking.

## What exists today (do not rebuild)

- Preventive-health programme: bounded schedulable tasks with costs, intervals, skill
  floors; noisy diagnostics; vaccination routing
  (`lat.md/livestock-systems.md` §Preventive herd health).
- Routine procedures (dehorning, castration, tagging, hoof trimming, dental) as paid,
  skill-gated actions with seeded complications (`lat.md/livestock-systems.md` §Routine
  procedures).
- Growth curves and weights by age (`lat.md/livestock-systems.md` §Nutrition and growth);
  rations evaluate per phase (`lat.md/livestock-systems.md` §Nutrition and growth).
- Spray resistance compounding from same-mode repeats
  (`lat.md/compliance-trade.md` §Application label checks) — the pattern for drench
  resistance.
- Power seam with outages and generator backup (`lat.md/land-water.md` §Farm utilities);
  dairy tank temperature excursion as the cold-chain precedent
  (`lat.md/livestock.md` §Dairy and processing).

## What to build

### Handling-day work orders

`schedule_herd_work_day` (kind: `trimming | weighing | vaccination | footbath | drench`)
books a dated session that musters the herd: consumes crew hours from the existing
capacity model, requires a qualified stockperson (doc 04's skill-sensitive outcomes apply —
a skilled handler lowers complication rolls), and executes the underlying routine-procedure
or programme actions at scale with per-head fees. One booking, one crew day, real
consequences — instead of a hundred micro-calls.

### FEC-directed vs blanket drench

- A faecal-egg-count diagnostic (existing noisy-diagnostic pattern) informs the drench
  decision; blanket drenching without FEC evidence raises an anthelmintic-resistance
  accumulator on a new `livestock.drench` stream, compounding future efficacy loss — the
  direct analogue of `resistanceFactorAfterSpray`.
- Withdrawal gates apply through the existing `checkLivestockSaleAllowed` path.

**Stream-name correction (additive, verified against `src/farmbench/core/rng.ts`):**
`parasites.resistance` is already declared in `RNG_STREAMS` and is currently unused — it is
the reserved home for exactly this anthelmintic-resistance draw. Use `parasites.resistance`
for the accumulator above; the `livestock.drench` name is retained here only as the original
proposal label. No new stream is required for this mechanic.

### Weighing and drafting sessions

A weighing day records actual weights (seeded noise around growth-curve values), which
then: adjust ration phases through the existing ration evaluation, update sale-timing
inputs for doc 12's weight-band marketing, and draft groups (keep/cull/finish) using the
existing cull-value logic. Scale calibration is a dated maintenance item (doc 11 pattern).

### Vaccine cold chain

- A `vaccineFridge` state on the premises: temperature excursion when the power seam
  fails and no generator backs it; excursion reduces the efficacy multiplier on the
  existing `health.treatment` stream for doses administered afterward, until restocked.
- A visible status read beside `get_safety_status`-style observation plus a low-severity
  alert; the failure is cheap, silent, and entirely preventable by the existing generator
  purchase — testing equipment monitoring for animal outcomes.

## Out of scope here

Heat detection systems, AI technician booking, and semen/embryo cold-chain storage
(excluded); visitor/vehicle biosecurity and isolation protocols beyond doc 05's light
incoming-animal option (excluded); necropsy and disease-incident classification
(excluded); slaughter-side processing detail (excluded).

## First slice

1. One trimming day as a booked session with crew cost and skill-gated complications.
2. FEC-directed vs blanket drench with a resistance accumulator.
3. One weighing session updating rations and a sale-timing input.
4. The vaccine fridge with a power-outage excursion and a generator remedy.

## Agent test

"Pre-breeding month: book the trimming and weighing days against the chore roster (doc
04) and the vet visit (doc 06); a FEC result says drench only the heavy-shedding group —
blanket-drenching the whole herd is faster but builds resistance you will pay for next
year; a storm knocks the power out the night before vaccination day."

## Acceptance criteria

- Absent seams: routine procedures, diagnostics, and vaccination behave exactly as today;
  standard hashes unchanged.
- Handling days consume real capacity and post real per-head costs; complications are
  seeded and skill-sensitive.
- Drench resistance compounds monotonically and is visible in diagnostics as reduced
  efficacy.
- Fridge excursions reduce administered-dose efficacy deterministically and are
  observable before the next vaccination day.
- Invariants reject sessions without herds, weights outside growth-curve bounds, and
  fridge records with impossible temperatures.

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/livestock-systems.md` §Preventive herd health | Schedulable tasks and noisy diagnostics to batch |
| `lat.md/livestock-systems.md` §Routine procedures | Skill-gated procedure pattern with complication rolls |
| `lat.md/compliance-trade.md` §Application label checks | Resistance-compounding pattern to mirror |
| `lat.md/livestock.md` §Dairy and processing | Temperature-excursion precedent for the fridge |
| `lat.md/land-water.md` §Farm utilities | Power/generator state that breaks the cold chain |
| `lat.md/livestock-systems.md` §Nutrition and growth | Weights and ration phases a weighing session updates |

**Absence check**: `rg '(herdWorkDay|weighSession|fescDir|drenchResistance|vaccineFridge)' src` → no hits; re-run before implementation.
