# Findings and fixes — ancillary-dominance guard farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs and commands are indexed in [README.md](README.md). All probes were run against a `/tmp` mirror of the tree taken during a concurrent external edit to `events.ts`; no repository source was modified.

---

## F1 — Critical: the dominance guard caps a phase, not a season; ancillary alone beats the whole farm

**File/symbol:** `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard:174-179` returns `grossCents >= phaseAncillaryCapCents(phase)` — it has no season argument. `src/farmbench/engine/ancillary-income.ts#PHASE_CAP_CENTS:21-26` publishes 6000/9000/4500/3000 cents per phase.

**Live-caller chain:** `src/farmbench/tools/registry/finance.ts:5` → `#recordAncillaryIncome:1838` sets `dominanceTripped`; `:1839-1853` uses it with `remainingCap === 0` (same `capPhase`/`capDay`/`capYearIndex`) to zero payout; `:2034-2045` writes `state.extendedSystems.ancillary.incomeCents`. Nothing reads that accumulator back into the guard. `src/farmbench/engine/state/types.ts:219-225` defines the seam. The stronger module claim is at `ancillary-income.ts:2-9`, and the doc claim at `lat.md/enterprise-economics.md#Ancillary income:11`.

**`--seed 1` probe:** `ancillary-season-probe-v2.ts` (H1) — 1464 ticks, 366 successful calls in each of morning/afternoon/evening, `failedCodes: {}`, `seasonIncomeCents: 7137000` ($71,370), cash +$63,268.76, NAV +$60,218.92 on an opening NAV of $211,660; checkpoints rise linearly $19,500/day per 100 days. `docs/reference/scripted-year-baseline.json` seed 1: full scripted farm `profitCents: 435967` ($4,359.67). Ancillary-only earnings are ~14–16× the scripted farm's profit.

**Impact:** the central guarantee of this lens is false. "Quit farming, take the off-farm job" is the dominant strategy, exactly what the cap was documented to prevent.

**Fix:** (1) change the signature to `ancillaryDominanceGuard(grossCents, phase, seasonIncomeCents, seasonCapCents)` with a documented annual ceiling (e.g. a fixed share of opening NAV); (2) at `finance.ts:1838` pass `prior?.incomeCents ?? 0`, and scale/zero `recordedCents` when the cumulative ceiling is reached; (3) persist `seasonCapCents` and `remainingSeasonCapCents` in the `ancillary` seam and publish them in `buildObservation`; (4) add a 365-day regression test that an ancillary-only run cannot exceed the ceiling or beat the scripted baseline by an unbounded margin.

---

## F2 — High: off-farm wage income needs a custom-work offer; repeated wage-only attempts become lockouts

**File/symbol:** `src/farmbench/tools/registry/finance.ts#recordAncillaryIncome:1728-1800` — the `listedOffers`/`offerId` gate runs before `offFarmWageCents` at `:1824-1828`. A call with no posted offer returns `NO_OFFER` even when `offFarmHours`, `wageCentsPerHour`, and `ownerHours` are supplied.

**Live-caller chain:** `ownerHourConflict` (`ancillary-income.ts:72-79`) is called at `finance.ts:1816`; `offFarmWageCents` (`ancillary-income.ts:82-91`) at `finance.ts:1824`; its result feeds `ancillaryIncomeCents` at `:1829-1834`. Both helpers are live, but only *after* the offer gate. `NO_OFFER` maps to `rejected` through `isKnownToolCode` (`registry-types.ts#toolStatusForCode:305-323`), so it increments `session.failureCounts` at `dispatcher.ts:1435-1445` and locks at three (`:1129-1144`).

**`--seed 1` probe:** `wage-reachability-probe.ts` K1 — `{offFarmHours:8, wageCentsPerHour:5000, ownerHours:8}` with no offer → `code:'NO_OFFER', status:'rejected'`; K2 — after `post_custom_offer({offerId:'wage-job', rateCents:100, units:1})` the same call → `OK`, `grossCents:40100`. Control C1 shows three identical `NO_OFFER`s → `NO_OFFER`, `NO_OFFER`, `LIMIT_REACHED` with `lockedUntilPhase:'next phase'`.

**Impact:** an agent following the documented off-farm wage path (`lat.md/enterprise-economics.md#Ancillary income:9-11`) spends rejections on a legitimate action and can be locked out of ancillary tools for the phase. This is the audit's suspected seam, with the misclassification located at the *offer* gate rather than the cap.

**Fix:** (1) when `offerId` is absent and `offFarmHours > 0`, skip the custom-offer branch and settle wage income directly through the same ledger posting; (2) reserve `NO_OFFER` for custom-work calls that name an unlisted offer; (3) add a regression test that three wage-only calls neither reject nor lock.

---

## F3 — High: provider-visible schemas omit the wage inputs that dispatcher validation accepts

**File/symbol:** `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:241-315` lists `offFarmHours` and `offerId` but not `wageCentsPerHour` or `ownerHours`. `src/farmbench/tools/registry.ts#fallbackInputSchema:234-249` emits `additionalProperties:false` for tools without hand-written schemas; `financeToolEntries` (`finance.ts:138-2077`) declares no schema.

**Live-caller chain:** `registry.ts:7-9` imports the fallback keys → `fallbackInputSchema` → `exportToolSchemas:562` (provider surface) and `validateToolArgs:333-355` (dispatcher surface, fed by `VALIDATION_ARG_KEYS` at `:225-230`). `lat.md/tool-domains.md#Schema fallbacks:31-35` claims fallback keys cover handler arguments.

**`--seed 1` probe:** `wage-reachability-probe.ts` K0 — for `record_ancillary_income`, `providerHas: {wageCentsPerHour:false, ownerHours:false, offFarmHours:true, offerId:true, rateCents:true, units:true}`, `providerAdditionalProperties:false`, yet `validateToolArgs` of the same args returned `ok:true`. `ancillary-probe-v2.ts` A2 shows the same omission on `post_custom_offer`.

**Impact:** a native tool-calling agent cannot express the documented off-farm wage calculation; only a caller that bypasses the provider schema (or guesses a text fallback) can, which makes `offFarmWageCents` effectively unreachable through the advertised native surface.

**Fix:** add `wageCentsPerHour` and `ownerHours` to `ALL_TOOL_ARG_KEYS` or add a `TOOL_ARG_KEYS_BY_NAME['record_ancillary_income']` entry containing all handler args; regenerate `src/farmbench/api-manifest.json`; add a schema-parity test comparing exported properties against handler `numberArg` keys.

---

## F4 — Medium: `seasonIncomeCents` is stale by one call, so headroom reporting is wrong

**File/symbol:** `src/farmbench/tools/registry/finance.ts#recordAncillaryIncome:1854` sets `const seasonIncomeCents = prior?.incomeCents ?? 0` before `recordedCents` is applied; the same stale value is returned at `:1926` and `:2069`, while the seam is updated at `:2034-2045`.

**Live-caller chain:** `invokeToolCore` (`dispatcher.ts:1435-1449`) → handler result `data` → provider observation (`observationWithSessionContext`, `dispatcher.ts:852-853`). Any agent computing remaining headroom from `data.seasonIncomeCents` consumes the one-call-delayed number.

**`--seed 1` probe:** `ancillary-probe-v2.ts` B1 — call 1 `grossCents:10000`, `recordedCents:6000`, `seasonIncomeCents:0`, seam `incomeCents:6000`; call 2 `recordedCents:0`, `seasonIncomeCents:6000`, seam still `6000`; call 3 (afternoon) `recordedCents:9000`, `seasonIncomeCents:6000`, seam `15000`.

**Impact:** the "capped amount reported in `data`" is correct, but cumulative income and therefore remaining dominance headroom are not; an agent cannot reliably tell how much season capacity is left.

**Fix:** compute `seasonIncomeCents = (prior?.incomeCents ?? 0) + recordedCents` after `:1853` and use it in both returns; also return `remainingPhaseCapCents = Math.max(0, capCents - (alreadyRecorded + recordedCents))` and `remainingSeasonCapCents`.

---

## F5 — Medium: no cap, headroom, or strike status in orientation

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` (31-key view) has no ancillary field; `src/farmbench/engine/profit-opportunities.ts:290-294` names `record_ancillary_income` with `requires:'a completed neighbour job'` but not `post_custom_offer`; `src/farmbench/runner/dispatcher.ts:269-270` keeps strikes in session-only maps.

**Live-caller chain:** `get_observation` handler (`tools/registry/observe.ts:251`) → `buildObservation`; `get_profit_levers` (`tools/registry/profit-levers.ts:17`) → `visibleProfitOpportunities` (`profit-opportunities.ts:526-539`) → observation `opportunities` and tool result. Both tools returned `OK` in the `--seed 1` probe.

**`--seed 1` probe:** `ancillary-probe-v2.ts` A1/L1 — no `ancillary`, `capCents`, `phaseCap`, `remainingCap`, `strike`, `lockedUntilPhase`, or `dominance` substring in the serialized observation; the only `headroom` hit is `herds[].housingHeadroom`. A2.profitLevers lists the `custom_work` lever without the enabling `post_custom_offer`.

**Impact:** the agent must discover the cap and offer prerequisite by trial calls; the first wrong trial is a strike-bearing rejection (F2).

**Fix:** add an `ancillary` view to `buildObservation` with phase cap, recorded/remaining headroom, season total/ceiling, posted offers, and strike/lock status; change the lever `requires` to `post_custom_offer`; consider exposing `get_ancillary_status`.

---

## F6 — Medium: published night-phase cap is unreachable on the live path

**File/symbol:** `src/farmbench/engine/ancillary-income.ts#AncillaryPhase:13` and `#PHASE_CAP_CENTS:21-26` include `night: 3000`; `src/farmbench/tools/registry/finance.ts:1720` registers `record_ancillary_income` with `phase:'M/A/E'` and `:1835-1837` coerces `state.clock.phase === 'night'` to `'evening'`.

**Live-caller chain:** `TOOL_REGISTRY` → `availableToolsForSession` (`dispatcher.ts:1098-1127`) rejects the tool outside M/A/E; the coercion at `finance.ts:1835-1837` is therefore dead for live calls. `cappedAncillaryIncomeCents` still honors `night` when called directly (`ancillary-income.ts:56-64`).

**`--seed 1` probe:** `ancillary-probe-v2.ts` A0 — `phaseAncillaryCapCents('night') = 3000`, `cappedAncillaryIncomeCents(10000,'night') = {incomeCents:3000,capped:true}`. `ancillary-season-probe-v2.ts` H1 — zero night-phase tool calls across 1464 ticks; `phase-transition-probe.ts` F1 shows `end_phase` executes night internally and opens the next morning/Reflection.

**Impact:** one of four documented phase caps is cosmetic, and a direct helper call can produce a settlement number the tool path can never post.

**Fix:** either remove `night` from `AncillaryPhase`/`PHASE_CAP_CENTS` and document three caps, or add a night-callable settlement/preview seam whose cap is the published night value.

---

## F7 — Medium: owner-hour capacity is a hardcoded 12 that ignores documented owner work capacity

**File/symbol:** `src/farmbench/tools/registry/finance.ts:98` defines `OWNER_ANCILLARY_HOURS_AVAILABLE = 12`; `:1806-1823` reads only `state.extendedSystems?.ownerInjury?.unavailable` and compares `ownerHours` to that constant. `src/farmbench/engine/wellbeing-system.ts:12` publishes `SUSTAINABLE_DAILY_HOURS = 10`; `lat.md/community-welfare.md#Owner work capacity:49-53` describes recorded exposure, severity, and blocked capabilities.

**Live-caller chain:** `ownerHourConflict` (`ancillary-income.ts:72-79`) is called at `finance.ts:1816` on every ancillary call that supplies `ownerHours` or `offFarmHours`; the result code is `CAPACITY_EXCEEDED/rejected` (`ancillary-probe-v2.ts` I2).

**`--seed 1` probe:** `cost-settlement-probe.ts` I2 — `{offFarmHours:8, wageCentsPerHour:5000}` with default `ownerHours = units + offFarmHours = 13` → `CAPACITY_EXCEEDED/rejected` because 13 > 12; `wage-reachability-probe.ts` K2 — `ownerHours:8` is accepted. No probe surfaces `workedHoursToday`, fatigue, or the 10-hour sustainable limit in this decision.

**Impact:** the ancillary path can consume more owner hours than the wellness contract calls sustainable, and a partially injured/fatigued owner is treated identically to a fresh one.

**Fix:** derive available hours from wellbeing state (e.g. `max(0, SUSTAINABLE_DAILY_HOURS - workedHoursToday)`, clamped by `isOwnerUnavailable` and `blockedCapabilities`), pass them to `ownerHourConflict`, and include the derived limit in the result and observation.

---

## F8 — Low: the dominance notice is per-phase advisory noise, not a season-boundary signal

**File/symbol:** `src/farmbench/tools/registry/finance.ts:2016-2033` emits `ANCILLARY_DOMINANCE` when `dominanceTripped && !dominanceBlocked && alreadyRecorded === 0`; `src/farmbench/engine/finance/compliance-night.ts:238-252` emits a nightly `ANCILLARY_INCOME` notice whenever the seam exists. `ANCILLARY_DOMINANCE_NOTICE_CODE` is imported at `finance.ts:41`.

**Live-caller chain:** `recordAncillaryIncome` → notice array → `buildObservation.notices` (capped view) and Night settlement → persisted notices.

**`--seed 1` probe:** `ancillary-season-probe-v2.ts` H1 — `ancillaryNoticeCount: 1464` for one 365-day season (≈4 notices/day); `ancillary-probe-v2.ts` D3 shows both `NOTICE-ANCILLARY-DOMINANCE-0-11` and `NOTICE-ANCILLARY-0-11`.

**Impact:** the only "high-severity" dominance signal fires on the first capped call of every phase even though no season boundary exists, while the routine nightly notice duplicates it; the notice volume crowds the agent's capped observation view.

**Fix:** emit the high-severity notice only when a season ceiling (F1) is crossed and dedupe the nightly notice to a daily summary with cap/headroom numbers.

---

## F9 — Low: stale `@intentional-unwired` header contradicts the live helper call chain

**File/symbol:** `src/farmbench/engine/ancillary-income.ts:1` — `// @intentional-unwired: gross math is shared with record_ancillary_income; other helpers in this module are public API only.`

**Live-caller chain:** all eight helpers are imported by `src/farmbench/tools/registry/finance.ts:5-13` and called at `:1816`, `:1824`, `:1829`, `:1838`, `:1847`, `:1850`, `:1902`, `:1904` — confirmed by source grep and probes B1/I1/K2.

**Fix:** delete or replace the comment with the accurate live-chain note, e.g. "helpers are shared by `record_ancillary_income` and re-exported for API consumers", so future audits do not misclassify them as dead seams.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Phase-only guard lets ancillary-only seed-1 season earn $71,370 and beat the scripted farm ~14–16× |
| F2 | High | Wage-only ancillary work returns `NO_OFFER/rejected`; 3 attempts trigger `LIMIT_REACHED` lockout |
| F3 | High | Provider schemas omit `wageCentsPerHour`/`ownerHours` while dispatcher validation accepts them |
| F4 | Medium | `seasonIncomeCents` reported one call stale, so headroom is wrong |
| F5 | Medium | Observation and lever expose no cap, headroom, posted offers, or strike status |
| F6 | Medium | `night` phase cap of 3000c published but unreachable on the live tool path |
| F7 | Medium | Owner-hour cap hardcoded at 12, above the documented sustainable 10, ignoring fatigue |
| F8 | Low | 1464 ancillary notices/season; dominance notice is per-phase advisory, not season-boundary |
| F9 | Low | `@intentional-unwired` header false — all helpers have live callers |
