# Readiness-blind-spot farmer — readiness audit index

Scope: one narrow systems lens — **do crew and herd readiness name the exact due chore, the day it is due, and the tool/capability that satisfies it?** The audit adopts a season-playing agent, runs fixed `--seed 1` dispatcher probes through the public tool surface, traces `careStatus` → `Observation.readiness` → enabling tool → state settlement, and checks the 365-day horizon. It does not audit general profitability, unrelated tech trees, the farmer's home life, or post-death succession. No live model provider was invoked.

## Probe setup

All observed results below came from actually running the repository through its public tool surface with the working Bun (`export PATH="/workspace/.tools:$PATH"`), `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-03`, and seed `1`. No report value was hand-authored: the probe scripts live in [probes/](probes/) and their JSON output is summarized here. The worktree has **concurrent uncommitted `src/` edits** by other processes; seed-1 readiness probes all parsed and ran, so no mirror was needed for them (the one adjacent scripted-driver failure is flagged as possibly worktree-dependent).

| Probe | Command | Observed |
|---|---|---|
| Smoke check | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, clock day 2 morning |
| Registry scan | `bun .probe-tools.ts` | 419 tools; `get_observation`, `get_herd_status`, `husbandry_task`, `manage_livestock` registered |
| Main readiness probe | `bun .../probes/probe.ts` | readiness keys `[crew, herdCare]`; `HerdCareObservation` keys `[herdId, due, neglected, withdrawalTicks, housingHeadroom]`; no due-day/tool/alternative field; `due` == `careStatus.reasons`; blocked `manage_livestock` returns alternatives, `husbandry_task` still OK |
| Due-day path probe | `bun .../probes/probe-due-day.ts` | day 17: `careStatus` & `get_herd_status.care` show `lastFedDays:16`, `lastWaterDays:16`, `lastInspectionDays:16`, reasons incl. `inspection`; `readiness.herdCare` drops all day fields |
| Task-name probe | `bun .../probes/probe-task-name.ts` | `due=[inspection, feed_reserve_empty, water_reserve_empty]`; `husbandry_task task=<literal reason>` → `VALIDATION_ERROR` for all three |
| Crew-duty probe | `bun .../probes/probe-crew-duty.ts` | crew keys `[workerId, role, skill, fatigue, managerId, morale, performance, certifications, spendLimitCents, qualifiedOperations]`; no due/chore/day field; overdue duties only in `alerts`/`manage_workforce gaps` |
| 365-day contrast | `bun .../probes/probe-season.ts` | 3 runs to tick 1460: driven observed readiness 364 days, `daysWithDue:0`, `careCalls:0`, `hasLedger:false`, health 0; no-care control identical; proactive 1092 care calls, health still 0 |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | 1460 steps, final hash `5be0f980…`, `navCents: 20052656` |
| Fixed-seed scripted year | `bun run farmbench run --driver scripted_farm_year --seed 1` | exit 1, `Canonical JSON does not allow values of type undefined` (adjacent; worktree has concurrent src edits) |

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — is the observe tool registered, dispatched, and callable from a fixed-seed run?
2. [Care status source](02-care-status-source.md) — how `careStatus` computes due days and neglect for the herd.
3. [Readiness in observation](03-readiness-in-observation.md) — does `Observation` carry the due chore, due day and blocked capability?
4. [Alternative paths](04-alternative-paths.md) — when a capability is blocked, does readiness name a usable alternative?
5. [Crew readiness](05-crew-readiness.md) — does crew readiness mirror herd detail or stay a coarse summary?
6. [Action](06-action.md) — can the named tool resolve the chore and settle it in state?
7. [Feedback](07-feedback.md) — does readiness update so the agent can confirm resolution?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a fixed-seed year produce observable readiness-driven evidence, or is the mechanic cosmetic?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — a herd with no care ledger is never flagged by readiness; a 365-day `--seed 1` readiness-driven run observed readiness 364 days with zero due chores and never started care.
2. **Critical** — `HerdCareObservation` carries only `due` (reason strings); due days from `careStatus`, the enabling tool, and blocked-capability alternatives are all dropped before the agent sees them.
3. **High** — readiness `due` strings (`inspection`, `feed_reserve_empty`, `water_reserve_empty`) are not valid `husbandry_task` task arguments; literal use returns `VALIDATION_ERROR`.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` docs plus root `README.md` (excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/tools.md#Observations` (readiness view promise), `lat.md/community-welfare.md#Animal care` (care tasks, `careDutyCoverage`, `herdIsNeglected`), `lat.md/livestock.md#Herds` (`get_herd_status` care ages/reasons), `lat.md/community-welfare.md#Owner work capacity` (blocked capabilities and alternatives), `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` (standing duties), `lat.md/simulation.md#Phase clock` / `#Tick ordering`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/agent-readiness.md` (remediation claims about readiness/opportunities).
