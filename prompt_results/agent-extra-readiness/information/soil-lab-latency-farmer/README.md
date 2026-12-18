# Soil-lab-latency farmer — agent-readiness audit

Lens: **soil-test turnaround, sampling conditions and nitrate credit deliver delayed, noisy value rather than instant ground truth.**

Persona: an AI agent playing one fixed-seed 365-day season through the public tool surface (no live model provider). Every finding is derived from the **current** checkout's source and non-test design docs; a prior report in this folder was treated only as a historical lead.

**Verdict: READY-WITH-GAPS.** The core loop is live and correctly delayed: `soil_test` prices and records a composite test, `soilTestTurnaroundDays` / `addSoilTestBusinessDays` set a seed-addressed business-day availability date, `soilTestResultAvailable` withholds every credit consumer, condition warnings widen/invalidate the reading, and `settleSoilTestNitrateCredits` applies a once-only credit to field soil N on the night path. The suspected seam (an early credit, or a reading that conditions never change) is **not confirmed** on the live paths. The gaps are (1) the documented waterlogging trigger is unreachable through the only public submission tool, (2) `scout_field_visit` cannot vary sampling conditions at all, (3) the heavy-rain check is silently skipped in the opening week, (4) the settled credit never changes the actual `fertilise_field` rate — it only moves soil N and advisory readouts — and (5) the once-only settlement stamp is never published to the agent.

## Evidence labels

- **source-verified** — read directly in this checkout; every finding cites a file/symbol pair and its live caller chain.
- **committed-artifact** — a committed doc/artifact assertion (used only where no live caller exists to trace).
- **runtime-probed** — none. The fixed-seed dispatcher/script probe called for by the prompt was deliberately **skipped** per operator instruction; no tests, no test harnesses, no CLI run, no live model provider were invoked. Runtime behavior was **not re-probed**; all conclusions rest on static file/symbol evidence.
- **historical** — the prior report in this folder, used only to locate leads and verified against current source.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Sampling | [01-sampling.md](01-sampling.md) | 1,500¢/composite is posted to ledger + cash; conditions are derived from state, caller values ignored. |
| 2 | Turnaround | [02-turnaround.md](02-turnaround.md) | Seeded 25/60/15 draw over 1–3 business days; weekend-skipping availability date persisted. |
| 3 | Availability gate | [03-availability-gate.md](03-availability-gate.md) | `soilTestResultAvailable` gates every live consumer; invariant stops back-dating. |
| 4 | Noisy reading | [04-noisy-reading.md](04-noisy-reading.md) | Condition multiplier and invalidated analytes change the reading; IDW raster is precision-grid only; waterlogging trigger is dead. |
| 5 | Credit timing | [05-credit-timing.md](05-credit-timing.md) | Settlement refuses unavailable tests and stamps once; owned by the strip-trial night pass. |
| 6 | Dating | [06-dating.md](06-dating.md) | Age/half-life/`activeGrowingConditions` are explicit; staleness has no expiry enforcement (documented). |
| 7 | Decision | [07-decision.md](07-decision.md) | Credit moves MRTN band and warns in the N work order but does not change the applied rate. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Delayed noisy credit reaches soil N and cash; no committed lens prices it; not runtime-probed. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and exact symbol-level fixes.

## Design-doc basis

Only the non-test `lat.md/*.md` docs and root `README.md` were read as the design contract, in particular:

- `lat.md/precision-agronomy.md#Soil testing` — composite costs, sampling-condition uncertainty, turnaround, nitrate credit, IDW interpolation.
- `lat.md/information-programs.md#Information dating` — dated information artifacts and the soil-test timing seam.
- `lat.md/core-primitives.md#Calendar`, `lat.md/simulation.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/public-api.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/scoring.md#NAV and counterfactual evidence` for the clock, tool surface, field seam, invariants and evidence lanes.
