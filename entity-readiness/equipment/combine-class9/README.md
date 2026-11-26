# FarmBench individual-entity audit — combine (class 9) (`combine_class9`)

Overall verdict: **Partially functional**.
Technical support: **Partially functional** (catalog identity, acquisition, wear/fuel/breakdown, repair, lay-up, auction and NAV are source-wired; the advertised settings/calibration loss path and the 420 bu grain-tank/unload loop are not).
Economic result: **Not verifiable from source alone** (no dispatcher probe was authorized; no combine-specific fixed-seed 365-day NAV was measured). The 35-day lead and 45 L/h burn are source-real cost drivers.

## Audit basis

- Prompt: `plan-prompt/equipment-06-combine-class9.md` (§1–§6).
- Persona record used for evidence framing: seed **3** (published reference profitable seed chosen so no assumption of seed-1 profitability); ruleset **`standard`** (README default); opening scenario **default opening fleet** (which carries `combine_class7`, not `combine_class9`); horizon **365 days / 4 phases / 1460 ticks**. This framing is source/committed-artifact evidence only; no dispatcher run was executed.
- Design map read: all non-test `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`), root `README.md`, `CHANGELOG.md`. Status taken from `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; not from `plans/` or `deferred/`.
- Source-first: every finding below was derived from current `src/farmbench/**` before consulting any prior audit folder; prior reports were not used to establish status.
- Runtime: **not re-probed**. No `bun test`, no full `check` chain, no live provider, no dispatcher probe. Helpers/constants/notices without live callers are reported as unwired, not as loops.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read directly from current `src/` at the file:line cited. |
| `committed-artifact` | Dated design/state document (`lat.md/`, `README.md`, `CHANGELOG.md`) or committed catalog data. |
| `runtime-probed` | Result of an executed dispatcher/engine call. **None in this audit.** |
| `historical` | Prior audit or published reference figure; not proof of current source behavior. |

## Gate key

Exposed · Reachable · Executed · Effective · Observable+recoverable · Settled+durable · Repeatable+economical. A stage is *fully functional* only when all applicable gates pass.

## Findings summary

Counts: **Critical 0 · High 2 · Medium 3 · Low 2** (7 total). Full fixes and regression scenarios in `findings-and-fixes.md`.

| ID | Severity | One-line defect |
|---|---|---|
| CC9-001 | High | Combine setting windows / rotor-loss / calibration-cleared base loss are dead on the public harvest path; a second, inconsistent loss model runs instead. |
| CC9-002 | High | The 420 bu grain tank and `unload_grain` capability are catalog-only — no persisted tank state, no unload tool, no tank-full gate. |
| CC9-003 | Medium | Rock-ingestion downtime sets `readyTick` without `outOfService`, so the 2-day stop never grounds the machine. |
| CC9-004 | Medium | 500 km service trigger and `machineServiceOverdue` have no caller; odometer is `realism_v1`-only and the default ruleset never records distance. |
| CC9-005 | Medium | Header-switch time is computed (1 h, 8 km) but only switch distance is charged to a bound order; the hour is not deducted. |
| CC9-006 | Low | The priced 18% `headerMismatchOutcome` loss is unreachable — mismatched headers are rejected earlier at order creation/activation. |
| CC9-007 | Low | `applyCombineLoss` gates on a machine `combineSettings` seam that no public tool ever writes. |

## Stage index

| Stage | Document | Verdict | Gates failing |
|---|---|---|---|
| 1 Identity, catalog, acquisition | `stage-01-identity-catalog-acquisition.md` | Fully functional | — |
| 2 Work enabled, compatibility, headers | `stage-02-work-enabled-compatibility.md` | Partially functional | Effective, Observable+recoverable |
| 3 Field conditions, mud/frost/fuel | `stage-03-field-conditions.md` | Fully functional | — |
| 4 Settings and calibration | `stage-04-settings-calibration.md` | Not functional | Effective, Observable+recoverable |
| 5 Operation, buffers, refuelling | `stage-05-operation-capacity-refuelling.md` | Partially functional | Effective |
| 6 Wear, service, breakdown | `stage-06-wear-service-breakdown.md` | Partially functional | Effective (500 km arm) |
| 7 Repair and parts | `stage-07-repair-parts.md` | Fully functional | — |
| 8 Winter lay-up and cold start | `stage-08-winter-layup-cold-start.md` | Fully functional | — |
| 9 Storage/handling interaction | `stage-09-storage-handling.md` | Partially functional | Effective, Observable+recoverable |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Fully functional | — |
| 11 Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional | Effective, Observable+recoverable |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional | Economic not verifiable |

## Scope guardrails observed

Headers, crops, trucks, bins and contractors are examined only where a combine action depends on them (crop-scope gate, grain receiving, wet-holding clock, custom-hire fallback). No source, test, catalog, config or `lat.md/` file was modified; no sibling audit folder was touched.
