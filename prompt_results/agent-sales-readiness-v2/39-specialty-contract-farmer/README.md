# Specialty contract — agent-readiness audit

Lens: programmes require filed documents and identity gates, and caller marks must be ignored.
Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live
model provider).

**Verdict: READY-WITH-GAPS.** The program terms are the engine authority the tools read directly,
identity is rebuilt from persisted state, caller marks are echoed as ignored, and settlement pays a
capped premium only after every gate and document passes. Gaps: isolation evidence is caller-typed,
and the gate aggregate folds a string-valued cleanout evidence field.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Terms and gate state via reads; no preview. |
| 2 | Terms | [02-terms.md](02-terms.md) | Engine constant, not catalog data. |
| 3 | Identity gates | [03-identity-gates.md](03-identity-gates.md) | Gates block non-conforming lots. |
| 4 | Caller marks | [04-caller-marks.md](04-caller-marks.md) | `deriveIdentityRecord` ignores caller identity. |
| 5 | Settlement | [05-settlement.md](05-settlement.md) | Capped premium posted to cash. |
| 6 | Tools | [06-tools.md](06-tools.md) | All specialty entries registered. |
| 7 | Probe | [07-probe.md](07-probe.md) | Missing docs and forged marks are refused/ignored. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Value lands in cash, not standing. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
