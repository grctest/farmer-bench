# 03 — Concessions

**Question.** Does `counterQuoteForRound` produce a geometric concession schedule that a round actually uses?

**Answer.** It is wired and used, but the schedule is quantitatively inert in the shipped buyer profile.

## Source trace

- `src/farmbench/engine/negotiation.ts#openingCounterQuoteCents` — opening quote = fair × (1 ∓ opening concession × relationship factor + bounded noise).
- `src/farmbench/engine/negotiation.ts#jitteredCounterConcession` — per-round rate = clamp(`per_round_concession_pct/100`) × (1 ± 0.5 jitter).
- `src/farmbench/engine/negotiation.ts#counterConcessionProgress` — `1 − Π(1 − rate)` over rounds 2..round (geometric, one minus the product).
- `src/farmbench/engine/negotiation.ts#counterQuoteForRound` — `opening + (reservation − opening) × progress`; round ≤ 1 returns the opening.
- Live caller: `submitNegotiationOffer` calls it on the counter branch with `round + 1`, and the tool `make_negotiation_offer` persists the returned counter offer.

## Probe evidence (seed 1, `probes/probe-concession-schedule.output.txt`)

Buyer profile (`neg-buyer-standard`: `initial_concession_pct: 1.5`, `per_round_concession_pct: 1`, `max_rounds: 4`), corn mark 460:

| round | counter c/bu |
|---|---|
| opening | 453 |
| 1 | 453 |
| 2 | 453 |
| 3 | 454 |
| 4 | 454 |

A high ask (900) is countered at essentially the opening price for the whole window. The reservation is 515, so the counterparty moves ~1 c/bu of a 62 c/bu gap in four rounds.

## Why

`per_round_concession_pct` is a percentage of the *remaining* gap: `progress` after 3 steps ≈ 1 − 0.99³ ≈ 2.97%; 2.97% of the 62 c/bu opening→reservation gap is ~1.8 cents. The geometric formula is correct; the calibration is not meaningful at a 1% rate over 4 rounds (`lat.md/validity-evidence.md` publishes the concession band at 0.25–2.5% per round, so the profile is inside band and the band itself is the problem).

## Public transcript

`publicNegotiationSessions` filters `offers` to farmer offers plus the latest counterparty round (probe: 4 persisted offers, 3 public). The agent therefore sees each new counter but not the full concession series — which is consistent with hiding the schedule.

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **partial** — geometric schedule is live and used; it does not converge (finding F-02).

