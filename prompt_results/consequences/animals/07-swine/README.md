# Consequence audit — swine

Scope: the `swine` herd (aliases `swine_finish`, `pig`, `hog`; cap 100, 0-8 sows), pork/
piglet/manure outputs, and strictly coupled pens, water, workers, processors and
neighbours.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | standard |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation / difficulty / stance | baseline / standard / pragmatist |
| Horizon | 365 days (730 for persistent herd/carcass state) |
| Runtime | **not re-probed** (enhancement pass: no dispatcher probe authorized) |

## Evidence classes
source-verified · committed-artifact (`lat.md/`) · runtime-probed (none) · historical.

## Overall verdict

**Partially functional.** Technical support: the dedicated pork carcass grade, the
processor acceptance gate (welfare/withdrawal/quarantine/clinical-sick/weight/slot
capacity), manure constants and bunk-space assessment are implemented and
source-verified. Two seams stand out: swine is not mapped to any species-chore detail
kind, so even the advertised universal `mortality_pickup` chore is rejected for swine;
and the carcass grade ignores withdrawal/clinical sickness that the processor gate
enforces. Economic result: carcass grade discounts are state-derived, but a withdrawal
SWINE can be quoted grade `A` by the grade helper while being refused at delivery.

Verdict after enhancement pass: **Partially functional -> Partially functional
(unchanged)**. Enhancement pass: 1 confirmed · 3 corrected · 0 invalidated · 0 new.
The grade/gate seams (P-02, P-03) are re-graded to Low because the sale gate refuses
first at every live outlet and the acceptance grade is echoed, not priced; P-01 is
confirmed but deadstock disposal is reachable via `husbandry_task task=dispose`.

## Files
`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats
- Aliases are label variants of catalog id `swine`; no new ids are invented.
- Gestation/farrowing and manure-zone spread were not runtime-probed.
- No runtime probe: 365/730-day outcomes are source-derived only.
