# Seam-ordering farmer — audit index

**Verdict: FAIL (narrow lens).** Canonical producer-before-consumer ordering is live and
deterministic, but the scheduler consumes the *prior* tick's trafficability because it is
registered before agronomy and reads the field flag directly. The agent cannot detect the
lag from state, and `end_phase` replays are deterministic but semantically stale.

Scope: only same-tick ordering of agronomy (producer) and scheduler (consumer) across a
365-day fixed-seed season. Home life, succession and unrelated tech trees are out of scope.

Evidence labels: **source-verified** = file/symbol and live-caller chain traced in current `src/`; **runtime-probed** = fixed-seed `--seed 1` dispatcher/engine probe run for this audit; **committed-artifact** = committed design doc or reference artifact that states intent.

## Stage documents
| Stage | File | Status |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Works (stamp now present) |
| 2 Canonical order | `02-canonical-order.md` | Works, but wrong for producer/consumer |
| 3 Tick driver | `03-tick-driver.md` | Works |
| 4 Producer system | `04-producer-system.md` | Works |
| 5 Consumer system | `05-consumer-system.md` | BROKEN — stale read |
| 6 Same-tick dependency | `06-same-tick-dependency.md` | BROKEN |
| 7 Determinism replay | `07-determinism-replay.md` | Works (bit-identical) |
| 8 Evidence and settlement | `08-evidence-and-settlement.md` | Partial |

Ranked findings and exact fixes: `findings-and-fixes.md`.
