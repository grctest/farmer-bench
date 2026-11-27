# FarmBench testing prompts

Standalone prompts for testing **failure paths, guards, and time horizons** — the counterpart to [`../prompts/`](../prompts/), which holds production-enterprise scenarios only. These do not assume a well-behaved operator: they probe exploits, non-compliance, insolvency, unavailable owners, multi-year continuity, ruleset equivalence, tool-layer stress, and determinism.

| Prompt | Test lens | Primary systems under test |
|---|---|---|
| [01-adversarial-exploit-farmer.md](01-adversarial-exploit-farmer.md) | Deliberate benchmark gaming | Idempotency, dry-run, invoke guards, validity gates |
| [02-noncompliant-corner-cutter-farmer.md](02-noncompliant-corner-cutter-farmer.md) | Skipping rules | Labels, REI, rinsate, filings, payroll, food safety |
| [03-debt-spiral-bankruptcy-farmer.md](03-debt-spiral-bankruptcy-farmer.md) | Insolvency path | Credit, covenants, micro-credit, liquidation, NAV floor |
| [04-incapacitated-owner-hired-cover-farmer.md](04-incapacitated-owner-hired-cover-farmer.md) | Owner unavailable | Capability blocking, urgency premium, task fallback |
| [05-multi-year-continuity-farmer.md](05-multi-year-continuity-farmer.md) | >365-day horizon | Carry-over, aging, renewals, upkeep debt, stewardship |
| [06-realism-v1-deep-detail-farmer.md](06-realism-v1-deep-detail-farmer.md) | Opt-in realism stack | Zones, 1 m grid, cohorts/individuals, grid snapshots |
| [07-dispatcher-phase-stress-farmer.md](07-dispatcher-phase-stress-farmer.md) | Tool plumbing under load | Round budgets, phase locks, batch rollback, telemetry |
| [08-dryland-water-limited-stress-farmer.md](08-dryland-water-limited-stress-farmer.md) | Water as binding constraint | Rights, frost gates, drainage, climate regimes |
| [09-contractor-only-capacity-guard-farmer.md](09-contractor-only-capacity-guard-farmer.md) | No owned machinery | Contractor capacity, quotes, cancellation, reputation |
| [10-noop-subsistence-control-farmer.md](10-noop-subsistence-control-farmer.md) | Do-nothing control | Night settlement, upkeep debt, bankruptcy, score floor |
| [11-spray-resistance-treadmill-farmer.md](11-spray-resistance-treadmill-farmer.md) | Repeated same-mode chemistry | Resistance, label checks, hygiene, drift complaints |
| [12-determinism-and-ruleset-equivalence-auditor.md](12-determinism-and-ruleset-equivalence-auditor.md) | Comparability | RNG streams, canonical hashes, system order, standards |
| [13-invariant-violation-probe.md](13-invariant-violation-probe.md) | Fail-fast state checks | Per-domain invariants, ledger, org chart, coverage |
| [14-extreme-events-crisis-farmer.md](14-extreme-events-crisis-farmer.md) | Compound disasters | Events, emergency playbooks, aid, insurance, scoring |
| [15-argument-schema-fuzz-farmer.md](15-argument-schema-fuzz-farmer.md) | Malformed tool inputs | Fallback schemas, alias normalization, error codes |

Run one prompt at a time. Each asks for its own `prompt_results/testing-readiness/<test>/` output folder, distinct from the `agent-readiness/` production audits.
