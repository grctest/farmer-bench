# Stage 7 - Quality payoff under `--seed 1`

## What the loop needs

A broken-shell / low-shell-quality lot must earn meaningfully less than an intact high-shell lot. The prompt asks for a seed-1 comparison; the rerun rules forbid dispatcher probes, so this is a **source-level comparison - not re-probed**.

## Source-level comparison

From the source constants (egg base quote from the product catalog, shell stage, housing stage):

- Intact range flock, shell 96%: shell stage = min(1, 0.96) = 0.96; housing = 1.12; net egg stage about 1.075.
- Poor shell 70%, grade B: flock stage = 0.70; lot stage = 0.6; shell = 0.42; canonical grade `B` also cuts the base quote by 10%; housing depends on the herd.
- Contaminated lot: shell multiplier is floored by `1 - contaminationShare`, and the consumption gate refuses sale entirely.

The gap is real and large (roughly 0.42 vs 0.96 on the shell stage alone, plus the canonical 10%). The exact seed-1 cents were not measured.

## What works

Both quantity and price fall with shell quality, so the payoff is genuinely priced.

## What is broken or missing

The B-grade case over-penalizes because of the double discount (F-19-01), so the measured gap would overstate the intended quality effect.

## Fix

Resolve F-19-01, then re-run the seed-1 comparison in a normal session where dispatcher probes are allowed.
