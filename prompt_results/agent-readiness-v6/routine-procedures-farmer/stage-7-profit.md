# Stage 7 — Profit

Verdict: **not verifiable** economically; **partially functional** technically
Evidence: source-verified; no runtime probe.

## Question
Do skilled, under-skilled, repeated, skipped and complicated procedures differ through welfare, production, sale access, cash and NAV?

## What source proves
- Procedures cost `max(1, round(cost × head))` and raise the welfare procedure component; `procedureSaleMultiplier = 0.97 + score*0.06` is applied to realized sale price at `registry-livestock.ts:2605`/`2785`, and is published in observation.
- Complications cost 50% extra, add withdrawal (blocking sale), and lower the score (both buyer price and index).
- Under-skilled attempts are refused before cash moves (`SKILL_TOO_LOW`/`OPERATOR_NOT_QUALIFIED`), so there is no "cheap bad work" path.
- Skipping procedures leaves the score at its neutral baseline rather than a penalty; the economic reason to do them is welfare gating and the sale multiplier.

## What source cannot prove
Whether a procedure programme pays for itself on a fixed seed in 365 days. Requires an authorized fixed-seed run; none performed. No reference profitability assumed.

## Technical repeatability
Second procedure cycles work; same-day repeats are refused; record cap 20 bounds history.
