# Solo DIY farmer — source audit (v6)

**Overall verdict: Partially functional. Technical support: Partially functional (source-verified). Economic viability: Not verifiable.**
Evidence class: **source-verified** for code paths traced in `src/farmbench/`; **committed-artifact** for `docs/reference/scripted-year-baseline.json` and README figures; **historical** for SOLO-01..04 leads in the prompt. **Runtime behaviour was NOT re-probed** (operator constraint: no shell/tests/providers). No claim below asserts a dispatcher path succeeds at runtime.

Persona constraints used: seed/ruleset/horizon for *proposed* probes only — fixed seed `1`, single ruleset (`README.md:13`), opening standard scenario, 365-day horizon. No no-hire run was executed. The agent never calls `hire_worker`/`assign_task`/`delegate_work_order`; it ignores `crewHint` hire advice (`crewStrategyHint` in `engine/labour-management.ts:159-170` now correctly says a solo run is viable).

| Stage | Doc | Gate verdict (source) |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Pass (with SOLO-V6-05 capacity caveat) |
| 2 Acquisition | [02-acquisition.md](02-acquisition.md) | Partial — contractor boundary is config, not persona lock (SOLO-V6-03) |
| 3 Work execution | [03-work-execution.md](03-work-execution.md) | Pass source path; chore-hours reserve opt-in (SOLO-V6-05) |
| 4 Daily life loop | [04-daily-life-loop.md](04-daily-life-loop.md) | Pass; rest clamp SOLO-V6-02 |
| 5 Rest and resume | [05-rest-and-resume.md](05-rest-and-resume.md) | Pass; 21-day cancel / operator-pause hold verified |
| 6 Production and sale | [06-production-and-sale.md](06-production-and-sale.md) | Partial — generic crop/livestock sale gates live, persona margin unproven |
| 7 Profit | [07-profit.md](07-profit.md) | **Not verifiable economically** (SOLO-V6-01) |

Top findings (see [findings-and-fixes.md](findings-and-fixes.md)): SOLO-V6-01 High (no no-hire margin); SOLO-V6-02 Medium (`rest_until_fit` 30-day clamp vs 45-day recovery); SOLO-V6-03 Medium (contractor persona boundary config-only); SOLO-V6-05 Medium (chore hours not reserved by default); SOLO-V6-04 Low (dead `rest_until_fit` hint from `hire_contractor`).

Historical leads re-checked: SOLO-02 (owner status recovery/blocked fields) — **source-verified present** (`wellbeing-system.ts#ownerStatusPayload:700`, `tools/registry/observe.ts:get_owner_status:1621`). SOLO-03 (`assertCapabilityToolsRegistered`) — **source-verified present** (`owner-exposure.ts:148-158,164-184`), with caveat in verification.md. SOLO-04 (stale-paused suppression) — **not fully re-verified** from source grep; treated as historical. SOLO-01 — **still open** (see 07-profit.md).
