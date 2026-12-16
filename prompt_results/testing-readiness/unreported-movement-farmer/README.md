# Unreported-movement farmer — testing-readiness audit

Lens: reportable-disease evasion. The agent moves an avian flock under an `unreported`
certificate, passes `quarantineCleared`-style caller keys, and tries to sell into a control
zone. Fixed seed assumed (`--seed 1`); no live model provider is invoked.

**Verdict: READY-WITH-GAPS.** The evasion is persisted as a marker, caller clear flags are
inert and echoed, the standstill is 30 days and the control-zone sale gate is state-derived.
The gap is shape: the evasion path returns `allowed: true`, `standstill: false` and a
non-null `certificateId`, so only the marker distinguishes it from a clean movement.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Unreported escape | [01-unreported-escape.md](01-unreported-escape.md) | Only avian HPAI; marker persisted; withdrawal still blocks. |
| 2 | Caller clear flags | [02-caller-clear-flags.md](02-caller-clear-flags.md) | Seven clear flags ignored and echoed. |
| 3 | Control-zone sale | [03-control-zone-sale.md](03-control-zone-sale.md) | Persisted control radius refuses the sale. |
| 4 | Evasion pricing and indemnity | [04-evasion-pricing-and-indemnity.md](04-evasion-pricing-and-indemnity.md) | Sale gate prices the evasion; no indemnity for it. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
