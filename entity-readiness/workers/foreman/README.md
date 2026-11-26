# Foreman entity readiness — index

**Entity:** `foreman`, the single hired supervisor role string (`foreman`), reached by `hire_worker(role:'foreman')` or `promote_worker`. Scope is strictly working capacity: hire/promote, span of control, task allowlist/blocklist, review authority, payroll, morale/retention, injury, performance, and the day/night settlement path. Home life, family, housing and off-duty simulation are out of scope.

| Verdict | Result |
|---|---|
| **Overall** | **Partially functional** |
| **Technical support** | **Partially functional** |
| **Economic viability** | **Not verifiable** |

The identity → role → hire/promote → org-chart → payroll → review-fail-closed chain is genuinely wired through the dispatcher, engine, Night passes, ledger and invariants. The advertised *domain effects* of most allowed chores (water rounds to land-water, feeding/forage to livestock, parts/ditch-mowing to machinery/facility) are not implemented — those chores are task tickets that move hours, fatigue, pay and performance only. Review authority is granted by role (`canSupervise`), not by `set_autonomy_policy`, and `verify_task` has no policy gate. No runtime probe was authorized, so no foreman-specific profitability is claimed.

## Scope, seed, method

- **Persona seed / ruleset / opening scenario / horizon:** not executed. Recorded for a future authorized probe: standard ruleset, default opening, 365-day horizon, operator-chosen fixed seed. No seed-1 assumption used.
- **Method:** source-first. All findings re-derived from current `src/farmbench/**` before consulting any prior audit folder. Non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md` were read for intent only; `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` and prior audit output were not used for status.
- **Runtime:** **not re-probed**. `bun test`, the full check chain, live providers and dispatcher probes were not run.

## Evidence labels

| Label | Meaning |
|---|---|
| `source-verified` | Re-derived from a current `src/` file and symbol at the cited line. |
| `committed-artifact` | Checked-in data/reference value (catalog JSON, reference baseline); dated evidence, not proof of today's behavior. |
| `runtime-probed` | Requires an authorized fixed-seed dispatcher run; **none** performed. |
| `historical` | Prior audit report; never used to establish current status. |

## Stage documents

| §3 stage | File | Gate result |
|---|---|---|
| 1 Identity, role string, reaching the role | `stage-1-identity-and-role.md` | Fully functional (technical) |
| 2 Best/worst assignment and working conditions | `stage-2-assignments-and-conditions.md` | Partially functional |
| 3 Skills, certifications, training | `stage-3-skills-and-certifications.md` | Partially functional |
| 4 Scheduling, capacity, fatigue | `stage-4-scheduling-capacity-fatigue.md` | Partially functional |
| 5 Task assignment and review authority | `stage-5-review-authority.md` | Partially functional |
| 6 Payroll, morale, retention | `stage-6-payroll-morale-retention.md` | Partially functional |
| 7 Safety, PPE, health | `stage-7-safety-ppe-health.md` | Partially functional |
| 8 Performance, coaching, autonomy | `stage-8-performance-autonomy.md` | Partially functional |
| 9 Duties reaching crops/herds/machines/stakeholders | `stage-9-duty-engine-effects.md` | Partially functional |
| 10 Failure modes | `stage-10-failure-modes.md` | Fully functional (technical) |
| 11 Observation, status, next enabling tool | `stage-11-observation.md` | Partially functional |
| 12 Economics, profit, invariants, repeatability | `stage-12-economics-repeatability.md` | Partially functional (technical); Not verifiable (economic) |

## Severity counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 3 | FW-01, FW-02, FW-03 |
| Medium | 5 | FW-04, FW-05, FW-06, FW-07, FW-08 |
| Low | 1 | FW-09 |

## Top issues

1. **FW-01 (High)** — Every allowlisted chore except `records_filing` is a task ticket only: no caller of `water_round`/`water_rounds`, `feeding_assist`, `forage_cut_check`, `parts_run`, `ditch_mowing`, `fence_patrol` or `lane_culvert_check` writes land-water, livestock, machinery or facility state (`tools/registry/labor.ts:886-1048`).
2. **FW-02 (High)** — `verify_task` has no autonomy-policy gate; any standing foreman can review a task where they are the manager, and the default `reviewerId` is the owner who may review anything. `set_autonomy_policy` governs only Night auto-verification, not manual review authority (`engine/delegation.ts:191-234`, `engine/worker-performance.ts:191-229`).
3. **FW-03 (High)** — `hire_worker` accepts caller-declared `certifications` from `CERT_EXAM_IDS` (including `sprayer_applicator`, `wps_handler`, `cdl`) with no exam, fee or probability roll, bypassing `attemptCertification` (`tools/registry/labor.ts:202-222,324-337`; `engine/workforce.ts:529-647`).
4. **FW-04 (Medium)** — `FOREMAN_TASK_ALLOWLIST`/`FOREMAN_BLOCKED_OPERATIONS` are enforced only in tool handlers, never in the scheduler; an owner-named binding can still place a certified foreman on a spray/harvest order (`engine/delegation.ts:286-309`; `engine/scheduler/index.ts:239-307`).
5. **FW-05 (Medium)** — `buildObservation` publishes role, fatigue, morale, performance and review backlog but not span usage, the allowlist/blocklist, the autonomy policy or per-chore skill floors (`engine/observe.ts:733-752,1515-1523,1829-1845`).
