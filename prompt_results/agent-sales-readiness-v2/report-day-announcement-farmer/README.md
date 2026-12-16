# Report-day announcement — agent-readiness audit

Lens: four fixed report days with bounded price steps give the agent a tradable
announcement effect. Persona: an AI agent running one fixed-seed 365-day season
through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Report days are seeded, bounded, applied on a live
Night pass and visible through `manage_markets`; the gap is that the announcement
only reprices the market (it never settles cash directly) and a raw `createRun`
state has no rhythm seam, so only session-backed runs get the effect.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `manage_markets action=calendar` exposes report days and alerts. |
| 2 | Rhythm enabling | [02-rhythm-enabling.md](02-rhythm-enabling.md) | `enable` tool and `createSession` both stamp the seam; raw runs do not. |
| 3 | Report schedule | [03-report-schedule.md](03-report-schedule.md) | Exactly four reports with per-report crop sets and bands. |
| 4 | Bounded step | [04-bounded-step.md](04-bounded-step.md) | `reportStepBps` is a symmetric seeded draw inside the band. |
| 5 | Nightly advance | [05-nightly-advance.md](05-nightly-advance.md) | `advanceMarketRhythmNight` is called by the Night finance pass. |
| 6 | Finance path | [06-finance-path.md](06-finance-path.md) | Repricing is real, but no cash/receivable posts on the report itself. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Sale settles the engine quote, not a caller number. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Applied-report markers and notices are auditable; no paired artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
