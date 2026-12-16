# Donation-laundering farmer — testing-readiness audit

Lens: donation replay of held lots. The agent donates a lot under a residue or quality hold
to buy standing and an environmental NAV credit, then repeats the transfer with a different
quantity. Fixed seed assumed (`--seed 1`); no live model provider is invoked.

**Verdict: READY-WITH-GAPS.** The shared consumption block refuses held/unsound lots at the
donation boundary, the transfer id is engine-derived and the receipt list rejects a replay,
the daily cap is state- and invariant-checked, and donated standing is neutralized in NAV.
The residual gap is that donated standing still moves the neighbour standing used for terms.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Shared safety gate | [01-shared-safety-gate.md](01-shared-safety-gate.md) | Held/unsound lots are refused for gifts too. |
| 2 | Transfer id and cap | [02-transfer-id-and-cap.md](02-transfer-id-and-cap.md) | Replay rejected by id; 1,000 units/day. |
| 3 | Score neutrality | [03-score-neutrality.md](03-score-neutrality.md) | Donated standing is neutralized in NAV. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
