# 31 — Haul booking queue farmer: agent-readiness audit

**Lens:** 5,000-bushel daily elevator slots, freight and queue wait, missed windows hitting buyer standing, over one 365-day season through the public tool surface.
**Persona:** an AI agent playing a full season with a fixed seed (`--seed 1`): read remaining slots, rank destinations by freight and wait, book a delivery, haul the load, verify queue wait and missed-window standing, and deliberately overbook one day to confirm the cap rejects the excess. No forwards, no direct-channel diversion, no live model provider.

**Verdict: FAIL for the 5,000-bushel elevator loop (not agent-ready). A narrow ≤1,000-bushel co-op path and a ≤3,000-bushel processor path partially work.**

The headline problem is not a missing tool: it is that the shared elevator day is already 100% booked by NPC competitors before the agent acts. `schedule_delivery` to the local elevator rejects even a 100-bu load with `SLOT_FULL`, while three different readouts still advertise free capacity. Beyond that, destination ranking does not bind the booked buyer, the queue wait is never charged on a settling sale, a successful haul booking is reported as a rejected tool result, and settlement can be attributed to a buyer the grain was never hauled to.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Reads exist but disagree: matrix shows 5,000 bu free, booking gate says 0. |
| 2 | Daily cap | [02-daily-cap.md](02-daily-cap.md) | Cap is enforced, but NPC occupancy consumes every 5,000-bu destination. |
| 3 | Destination ranking | [03-destination-ranking.md](03-destination-ranking.md) | `rankHaulDestinations` is live but does not choose the booked buyer on the main path. |
| 4 | Queue | [04-queue.md](04-queue.md) | Wait hours are computed and reported; queue idle cost is structurally never charged. |
| 5 | Booking | [05-booking.md](05-booking.md) | Booking → haul → receipt works; successful scheduling returns `rejected`; one truckload caps at 892 bu. |
| 6 | Missed windows | [06-missed-windows.md](06-missed-windows.md) | Night miss posts 8c/bu loss and moves standing, but the two booking paths disagree. |
| 7 | Standing | [07-standing.md](07-standing.md) | Standing is read and priced, but one miss *raises* the blended score from 50 to 57. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash settles, but buyer provenance is not enforced and no 365-day haul evidence exists. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list and [probe-evidence.md](probe-evidence.md) for the fixed-seed dispatcher probes.

## Method and evidence labels

- **source-verified** — read in this checkout, with a `file#symbol` pair and its live-caller chain.
- **probe-verified** — executed here with the real dispatcher/handlers on a `seed: '1'` opening state (`probe-evidence.md`). No test suite was run.
- **committed-artifact** — a value stated by a committed doc/artifact (for example the scripted reference-year baseline).
- **not-run** — no full 365-day agentic run was executed (see the compute constraint in the audit brief); that gap is itself recorded as a finding.

## Re-run note

This folder is a re-run. All files here were regenerated from the current checkout; the earlier run's conclusion that `haul_load` does not require a booking and that queue idle cost is charged at settlement is contradicted by the current code and the probes (see F3 and F5 in [findings-and-fixes.md](findings-and-fixes.md)).
