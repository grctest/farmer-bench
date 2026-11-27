# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that readiness drives correct chores, or is the mechanic cosmetic/advisory-only?

## Intended contract (docs)

`lat.md/tools.md#Observations` says daily chores should not need hidden-state lookups; `lat.md/agent-readiness.md` records multiple remediation passes that published opportunities/readiness in `buildObservation`. `README.md` states the 365-day reference result is evidence, not a profitability claim, and `bun run reference:year` regenerates it.

## Observed seed-1 results

Three 365-day dispatcher runs (`probe-season.ts`, all to `clock.ticks: 1460`, year 1 day 1 morning):

| Run | Readiness reads | Days with a due chore | Care calls | `hasLedger` | Final herd health |
|---|---|---|---|---|---|
| driven (read readiness daily, act on any named chore) | 364 | **0** | **0** | false | 0 |
| control (never care) | 0 | 0 | 0 | false | 0 |
| proactive (ignore readiness, feed/water/inspect daily) | 0 | 0 | 1092 (all OK) | true | 0 |

CLI contrast: `bun run farmbench run --seed 1` → 1460 steps, final hash `5be0f980…`, `navCents: 20052656`; `bun run farmbench run --driver scripted_farm_year --seed 1` → exit 1, `Canonical JSON does not allow values of type undefined` (adjacent; worktree carries concurrent uncommitted `src/` edits, so this failure may be worktree-dependent and is not attributed to readiness).

## Interpretation

- **The readiness-driven agent never starts the care loop.** Because `careStatus` emits no reasons until a ledger entry exists (`care.ts:221-247`, `daysSince:340-347`), a herd bought in the opening state shows `due: []` every day for 365 days. The agent that follows readiness performs zero chores and ends with `hasLedger:false` — identical to the no-care control. This is the readiness blind spot: the advertised daily-chore signal is silent exactly when onboarding care is first needed.
- The mechanic is **not entirely cosmetic in the engine**: `careStatus.healthPenaltyPerDay` feeds `livestock-tick.ts:947` and welfare (`livestock-welfare.ts:114,133`), and the proactive run did mutate state (1092 OK care calls, ledger present). But in this seed-1 scenario even proactive care ended at health 0, so no published evidence shows readiness *driving* a correct-chore year that changes an outcome.
- No readiness-driven year artifact exists to inspect: the no-op driver advances the clock without care, and the scripted driver aborts before producing a score. Therefore the "observable evidence" the prompt asks for is absent.

## Fix

1. Emit an onboarding due reason for a ledger-less herd (Stage 2) so a readiness-driven season actually performs chores.
2. Add a scripted/deterministic **readiness-driven** driver that reads `readiness.herdCare` each day, resolves the named chore with the named tool, and publishes its season hash, health, welfare and NAV into `docs/reference/` alongside the no-op and scripted baselines.
3. Repair the seed-1 scripted driver's undefined-to-canonical-JSON write and regenerate the baseline (`bun run reference:year`, `bun run reference:check`) so there is a green 365-day reference to compare against.

## Evidence citations

`src/farmbench/engine/care.ts#careStatus:213-258,#daysSince:340-347`; `src/farmbench/engine/livestock-tick.ts:947`; `src/farmbench/engine/livestock-welfare.ts:114,133`; `src/farmbench/engine/observe.ts#buildObservation:813-855,1282`; seed-1 probe `probe-season.ts` (`driven`, `control`, `proactive`, `health_driven_vs_control`) and CLI runs `bun run farmbench run --seed 1` / `--driver scripted_farm_year`; `lat.md/tools.md#Observations`, `lat.md/agent-readiness.md`, root `README.md`.
