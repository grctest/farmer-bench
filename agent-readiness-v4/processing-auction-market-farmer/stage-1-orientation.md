# Stage 1 — Orientation (v4)

**Intended behavior (lat.md).** The agent should see sale-ready head, withdrawal/quarantine/standstill clocks and slot availability before choosing an outlet (`lat.md/livestock-systems.md#Movement, processing, and reportables`).

**Works now.** `get_herd_status` (`src/farmbench/tools/registry/foundation.ts#herdStatus:173`) exposes `withdrawal`, `care`, `reserves`, `housing`, `conditionScore`; `get_processor_queue` and `manage_markets action=weight|bid|calendar|report` are available (seed-1 probe tool list). Live-animal cash bids now work (`manage_markets action=bid crop=cattle` → `bidCents: 147342`), closing v3's PA-7 null.

**Broken / missing.** `buildObservation` still has no `outlets` projection: no slot calendar, fee preview, withdrawal/standstill countdown or weight advice. The agent must already know the separate read tools exist (PA-6). The `marketReport` object only says `{enabled, appliedReports}`.

**Exact fix.** Add `Observation.outlets` with remaining slots, next slot day, current fee schedule, per-herd gate clocks, weight-class advice and outstanding receivables.
