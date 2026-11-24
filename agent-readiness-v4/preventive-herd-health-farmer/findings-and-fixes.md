# Findings and fixes — preventive herd-health farmer (v4)

Severity-ranked re-analysis with exact file/symbol evidence. Every v3 finding (PHH-1..PHH-13, FIX-1) was re-opened against current source; no v3 line number was trusted. One seed-1 probe (`/tmp/opencode/probe-v4-phh.ts`) confirmed notice dedup and the cosmetic coverage/due gaps; cold-chain and full-year NAV claims are **source/artifact-verified, runtime not re-probed**. No probe result is invented.

Severity: **Critical** crashes a run; **High** core premise unimplemented; **Medium** real but cosmetic/gameable; **Low** observability/reachability friction. Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

---

## PHH-1 — Critical — FIXED — repeated diagnostic no longer crashes the tick

**v3:** two same-day `run_herd_diagnostic` calls produced identical notice ids; the next `end_phase` threw `TypeError: state contains duplicate notice IDs`.

**Current evidence.** `src/farmbench/engine/herd-health-programme.ts:8` imports `uniqueNoticeId` and `:204-207` wraps the base id: `uniqueNoticeId(\`NOTICE-HEALTH-${herdId}-${clock.yearIndex}-${clock.day}-${kind}\`, state.notices)`. Probe: two `scc` diagnostics returned `OK` with ids `NOTICE-HEALTH-H-001-0-1-scc` and `...-scc-2` (unique), and `advance_one_day` succeeded. **Fix:** none; keep a regression that a same-day repeat advances cleanly.

## PHH-2 — High — mostly FIXED — one result now reaches a downstream decision

**Fixed:** `src/farmbench/tools/registry/herd-work.ts:52-70` now finds the latest completed `fec` task, converts `result * 1500` to `fecEpg`, and derives `daysSinceFec` from `lastDoneDay`; the drench handler uses these as defaults (`:148-152`). **Open:** `healthProgramme[].result` is otherwise read only by `src/farmbench/tools/registry/herd-health.ts:108-110`, the health-programme module and `invariants-extra.ts:415`; no Night pass, disease system, welfare score, milk grade or sale gate reads `preg_check`, `lameness_score` or `scc` results (repo-wide grep). Source-verified, runtime downstream probe not re-probed.

**Exact fix.** Wire preg-check → gestation confirmation, lameness → foot-care/disease pressure, SCC → `milkSccDiscountFactor` (`src/farmbench/engine/dairy-operations.ts`), and emit a graded `HEALTH_RESULT_ABNORMAL` alert naming the enabling tool.

## PHH-3 — High — still-open — programme vaccination bypasses the cold chain

**Current evidence.** `src/farmbench/engine/herd-health-programme.ts:180-182` still calls `vaccinateHerd(updatedHerd, profile.pathogen, clock)` directly for `kind === 'vaccinate'`, with no `vaccineEfficacy(state)` roll — no import of the helper. The parallel `manage_livestock action=vaccinate` consults `vaccineEfficacy` (`src/farmbench/tools/registry/animal-care.ts:256-282`), so the two routes disagree under a degraded fridge.

**Exact fix.** For `kind === 'vaccinate'`, roll `vaccineEfficacy(state)` on a seed-addressed stream and only call `vaccinateHerd` when effective; return `vaccineEfficacy`/`vaccineEffective` in `data`. Add a test that a warmed fridge suppresses a programme vaccination.

## PHH-4 — Medium — still-open — skill floors do not bind by default

**Current evidence.** `src/farmbench/tools/registry/herd-health.ts:67` still uses `numberArg(input, 'operatorSkill', 1)` while `runHealthDiagnostic` rejects `operatorSkill < profile.minSkill` (`src/farmbench/engine/herd-health-programme.ts:147-148`) and all published floors are ≤ 0.6, so the default always passes unless the agent volunteers a low value. **Exact fix.** Derive skill from owner/worker state in the handler and report caller overrides in `ignoredArgs`.

## PHH-5 — Medium — still-open — coverage remains cosmetic

**Current evidence.** `healthProgrammeCoverage` (`src/farmbench/engine/herd-health-programme.ts:299-309`) is still read only by the status tool (`src/farmbench/tools/registry/herd-health.ts:110`). `advanceHerdDisease` uses raw `herd.vaccinations.length * 0.25` (`src/farmbench/engine/livestock-disease.ts:56-57`), not coverage. Probe: `get_herd_health_status` reported `coveragePct:100` after scheduling one task, with no disease/sale effect. **Exact fix.** Feed coverage into the Night disease multiplier and a bounded welfare/NAV adjustment; return `0`/`null` when no tasks exist.

## PHH-6 — Medium — still-open — intervals unenforced

**Current evidence.** `runHealthDiagnostic` (`src/farmbench/engine/herd-health-programme.ts:131-226`) never calls `taskIsDue` (`:238-`); it only checks task existence, skill and cash. Probe: a second same-day `scc` diagnostic returned `OK` and a second notice after the first. Repetition can still stack vaccination records toward `coveragePct` 1. **Exact fix.** Reject with `TASK_NOT_DUE` unless `taskIsDue(...).due`, or charge an early re-dose that does not add a second record inside `intervalDays`.

## PHH-7 — Medium — FIXED — FEC result reaches drench

**Current evidence.** `src/farmbench/tools/registry/herd-work.ts:52-70` derives `fecEpg`/`daysSinceFec` from the herd's completed `fec` task and the drench action defaults to them (`:148-159`), with caller values as explicit overrides. **Fix:** none; keep a regression that a scheduled FEC result changes drench efficacy.

## PHH-8 — Low — still-open — cold-chain seam needs a booked session

**Current evidence.** `src/farmbench/engine/herd-work.ts#herdWorkFor:71-80` returns an empty/synthetic fridge shape on reads (temp 4, efficacy 1) when `extendedSystems.herdWork` is absent, and `advanceHerdWorkNight` early-returns when the seam is absent, so a pure programme farmer never warms a fridge. Booking a herd-work session materializes it (v3 probe). Source-verified, runtime not re-probed in v4. **Exact fix.** Add a `manage_cold_chain` install/check/refuel tool or make the fridge always present; name recovery enabling tools.

## PHH-9 — Low — FIXED — first-herd default now documented

**Current evidence.** `src/farmbench/tools/registry/herd-health.ts:92-101` still defaults `herdId` to `state.livestock[0]?.id`, but the tool description now states "Defaults to the first owned herd." Probe: bare call returned `herdId:'H-001'`. **Fix:** none; optionally add an all-herd view.

## PHH-10 — Low — still-open — health tools absent from prompt cheat-sheet

**Current evidence.** `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS` still has no `schedule_health_programme`/`run_herd_diagnostic`/`get_herd_health_status`/`manage_herd_work` entries (grep). Native fallback schemas do expose `kind`/`task`/`operatorSkill`/`herdId`, so only text-only callers lose convenience. **Exact fix.** Add the four tool→arg mappings to `CORE_TOOL_ARGUMENTS`.

## PHH-11 — Low — still-open — programme care never stamps the care ledger

**Current evidence.** `src/farmbench/engine/herd-health-programme.ts` has no `recordCareTask` call (grep), so a programme vaccination does not update `lastVetDay`, satisfy the `health-withdrawal` duty or change `careStatus`/neglect/welfare, unlike `husbandry_task vaccinate` (`src/farmbench/tools/registry/animal-care.ts:251`). **Exact fix.** Call `recordCareTask` on a successful programme diagnostic and add a duty mapping for diagnostics in `careDutyCoverage`.

## PHH-13 — Low — still-open — vaccination expiry never checked

**Current evidence.** `src/farmbench/engine/livestock-disease.ts#vaccinateHerd:94-105` still writes `expiresDay`/`expiresYearIndex`, while `#advanceHerdDisease:56-57` counts all `vaccinations` with no expiry filter. Harmless within one 365-day season. **Exact fix.** Filter to unexpired records by absolute day in `advanceHerdDisease`; add a year-boundary pure-function test.

## PHH-12 — Medium — PARTIAL — published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with flags false/true/true. `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold; `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no health-specific band exists. **Fix:** none local; no positive *prevention-ROI* counterfactual was re-probed — the health programme is still a cost without priced payoff (PHH-2/5).

## FIX-1 — FIXED — preserved post-v2 baseline

Health tool exposure/gating (`src/farmbench/tools/registry.ts:458-487`, `registry/herd-health.ts:28,58,94`), bounded scheduling and rescheduling (`herd-health-programme.ts:94-122`), vet-debit/cash-credit settlement (`:185-221`), provider-native fallback schemas, owner-only Night passes (`src/farmbench/engine/labor-system.ts:585-595,926-928`), fridge power dependence (`herd-work.ts:304-342`) and the cold-chain-aware `animal-care.ts` vaccination route all remain.

## v3 findings now closed by applied fixes

- **PHH-1 (NEW CRITICAL)** — `uniqueNoticeId` at `herd-health-programme.ts:204-207`; probe.
- **PHH-7** — FEC result derived into drench args (`registry/herd-work.ts:52-70,148-159`).
- **PHH-9** — first-herd default documented (`registry/herd-health.ts:93`).

- **PHH-2 (partial)** — FEC→drench only; other results still inert.

Not closed: PHH-3, PHH-4, PHH-5, PHH-6, PHH-8, PHH-10, PHH-11, PHH-13; PHH-12 PARTIAL — published flags now verified bidirectionally but seed 1 remains unprofitable and no health-specific band exists.

## Follow-up re-scan against post-v4 landed changes

Re-scanned the still-open findings against the later landed change set against current source. **No additional still-open finding was demonstrably closed:** `runHealthDiagnostic` still calls `vaccinateHerd` with no efficacy roll (`herd-health-programme.ts:180-182`); `operatorSkill` still defaults to 1 (`registry/herd-health.ts:67`); `healthProgrammeCoverage` is still read only by the status tool; `taskIsDue` is still not enforced in `runHealthDiagnostic`; `herdWorkFor` still returns a synthetic fridge when the seam is absent; health tools remain absent from `CORE_TOOL_ARGUMENTS`; no `recordCareTask` in the programme; expiry fields still unchecked. Automation/power changes do not materialize a fridge for a pure programme farmer. New caveat: PHH-12 is PARTIAL — published flags verified bidirectionally, but seed 1 is unprofitable and no health-specific band exists.

## Recommended fix order

1. PHH-3 and PHH-5/6 — make vaccination cold-chain-aware and coverage/due intervals real; these define prevention.
2. PHH-2 residual and PHH-11 — wire remaining results and stamp care ledgers.
3. PHH-4/8/10/13 — skill derivation, fridge tool, prompt cheat-sheet, expiry; preserve PHH-1/7/9/12 with regressions.
