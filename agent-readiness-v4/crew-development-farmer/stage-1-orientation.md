# Stage 1 — Orientation (v4)

**Works.** `get_hire_market` exposes the seeded pool with skill/reliability/wage, and `get_worker_performance` returns performance plus farm-wide `delegationQuality`. Worker records and seams are readable via `get_workers`/`get_herd_status`-adjacent views.

**Still broken (CD-6).** `CrewReadinessObservation` omits `specialty` and `reliabilityScore` (`engine/observe.ts:266-282`), so an agent cannot see the very scores the strategy is built around from the observation surface. **Fix:** add specialty, reliability and per-worker review counts while preserving the deliberate separation of the three score fields. Source-verified, runtime not re-probed.
