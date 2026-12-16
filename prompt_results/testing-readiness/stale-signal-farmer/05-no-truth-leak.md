# Path 5 - No truth leak by solving value +/- band across days

Claim under test: solving `value +/- errorBand` across days must never recover
the concealed value exactly (`lat.md/validity.md#Exploits, metamorphic, and
counterfactual`).

## Reasoning from source (source-verified)

- Day n publishes `v_n = round2(t_n (1+b) + e_n s |t_n|)` and
  `B_n = ceil0.25((|b| + s) * max(1, |v_n|) * 1.5 * f)` where `s = 1-accuracy`,
  `e_n` is the hidden noise draw and `t_n` the hidden truth.
- The interval `I_n = [v_n - B_n, v_n + B_n]` contains `t_n` by the 1.5 slack,
  but its width depends on `|v_n|`, so intersecting across days narrows the
  candidate set only as fast as `|b| + s` and `f` allow - and `f >= 0.15`.
- `e_n` is drawn per request from the seeded advice stream keyed by
  `(seed, stream, day, phase, index)` (`lat.md/design-decisions.md#Determinism
  first`); nothing publishes `e_n`, and known parameters `b`, `s` alone leave
  `e_n * s * |t|` undetermined.
- Price signals snapshot request-day truth and publish `truthObservedAt`, but
  the observation value is still the noisy band, not the snapshot.
- The metamorphic and exploit suites (`lat.md/validity.md#Exploits, metamorphic,
  and counterfactual`) assert no positive margin from information round trips;
  the advice source list publishes accuracy 0.55-0.9, never 1.

## Observed state changes

Paid advice reads persist a bounded entry (`MAX_ADVICE_READS` 16) with its id
from seed/day/source/topic.

## Rejection codes

`DUPLICATE_ADVICE_REQUEST` for the same source/topic key within a day.

## Score effect

Information improves decisions; it cannot be exchanged for exact truth.

## Verdict

PASS (source-verified). Exact recovery would require knowing `e_n`, which is
never published, or accuracy 1, which the catalog forbids.
