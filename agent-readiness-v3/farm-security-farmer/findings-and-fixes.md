# Findings and fixes — Farm-security farmer (V3)

Severity-ranked. Every finding is `NEW`: the security seam was not covered by v1/v2 audits, and no post-v2 fix touched it. Evidence comes from seed-1 `createRun` -> `createSession` -> `invokeTool` probes and from current source, not from earlier audit line numbers.

## FS-01 — Critical — NEW — Duplicate alarm ids crash the next phase tick

**Evidence (probe).** Two `raise_security_alarm {siteId: 'FIELD-1'}` calls on day 1 both returned `ALARM-0-1-277652`. The next `end_phase` threw `TypeError: security control is invalid` from `assertSecurityState` (`src/farmbench/engine/state/invariants-extra.ts:1213-1228`) via `runTick` -> `endPhase` -> `advanceSessionPhase`.

**Cause.** `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm:237-244` builds the id from `yearIndex`, `day`, and `uniform(seed, 'events', day, 'alarm:${siteId}:${yearIndex}', 0)`. Same site + same day + same run seed yields the same draw and therefore the same id, while `assertSecurityState` requires `alarmIds.size === alarms.length`.

**Fix.** Make the id unique per event, e.g.
`const id = \`ALARM-${clock.yearIndex}-${clock.day}-${alarms.length + 1}-${Math.floor(draw * 1_000_000)}\`;`
in `raiseSecurityAlarm` (`src/farmbench/engine/farm-security.ts:244`). Keep the seeded draw for determinism. Additionally, have the tool handler in `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries:75-83` reject a guessed/duplicate id with a `DUPLICATE_ID` code instead of letting state reach the invariant gate. Add a regression test that two same-day raises at one site survive `end_phase` and produce two distinct ids.

## FS-02 — High — NEW — Seed 1 rolls zero theft events in a full season

**Evidence (probe).** A 365-day seed-1 run reached tick `1460` with `TOTAL theft events 0` and `ALL THEFT-RELATED POSTINGS []`. The only two events in the year were non-theft.

**Cause.** `src/farmbench/catalog/data/events/events.json:68-75` sets theft `annual_probability: 0.05`, `duration_ticks: 1`; `src/farmbench/engine/events.ts#createEventSystem:87-108` converts that to a per-tick hazard `1-(1-0.05)^(1/1460)`. The expected number of theft nights per seed-year is 0.05, so most seeds (including 1) see none.

**Fix.** This needs a product/economic-data decision, not an arbitrary constant: pick a theft frequency/exposure that makes loss prevention materially relevant (e.g. a seeded per-year theft draw so each test seed sees at least one qualifying night). Concretely, change `annual_probability` in `src/farmbench/catalog/data/events/events.json` and/or the per-tick conversion in `src/farmbench/engine/events.ts#createEventSystem:92`, with a regression test asserting a nonzero theft loss for fixed seed 1 and that a hardened farm's ledger losses are lower than an unhardened farm's. Until then, no tool-call sequence can demonstrate avoided losses on seed 1.

## FS-03 — High — NEW — Theft loss is posted twice; most of it bypasses deterrence

**Evidence (source + probe).** `src/farmbench/engine/events.ts#createEventSystem:129-147` posts an `Event loss` for theft at trigger time: `eventLossCents({eventId: 'theft', severity: 'low', exposureCents: 80_000})`. The low band is `(0.25+0.75)/2 = 0.5` (`src/farmbench/engine/events-breadth.ts:38`), giving **40,000 cents ($400) undeterred**. `src/farmbench/engine/finance/transfers-night.ts#theftNight:111-120` then posts `2,500 * theftDeterrenceFactor` (probe: `2,200` cents with a lock only) and caps at cash.

**Cause.** Two owners post the same event: the events tick system and the finance Night subsystem. Only the latter consults `theftDeterrenceFactor` (`src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`).

**Fix.** Make `theftNight` the sole posting owner and delete the theft branch in `src/farmbench/engine/events.ts#createEventSystem:129-147` (or route that branch through `theftDeterrenceFactor` and the same severity table). Add a test that exactly one theft posting occurs per theft event and that its amount equals `round(lossBySeverity * theftDeterrenceFactor(next))`. Also align the cash cap: currently events.ts has no `Math.min(cash, loss)` while `theftNight:120` does.

## FS-04 — Medium — NEW — `siteId` is unvalidated and deterrence is farm-wide

**Evidence (probe).** `install_security_control {siteId: 'NO-SUCH-SITE', controlId: 'lock'}` succeeded and stored `SEC-NO-SUCH-SITE-lock-1`; the factor changed from `1` to `0.88` as if the site were real. `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:329-345` iterates all controls with no site filter.

**Cause.** `installSecurityControl:142` and `runSecurityPatrol:196` check only `siteId.length === 0`; no cross-check against `state.fields`/site registry, and no site-aware loss model exists.

**Fix.** Validate `siteId` against a real site set (e.g. `state.fields.some(f => f.fieldId === siteId)`) in both handlers, returning `VALIDATION_ERROR` with a redirect hint. If the persona's site-targeting premise is to be honored, extend `theftDeterrenceFactor(state, siteId?)` to filter controls/patrols by site and have `theftNight` compute per-site exposure. If deterrence is intentionally whole-farm, document that in `lat.md/land-water.md#Farm security` and rename the argument to `siteLabel` to avoid implying targeting.

## FS-05 — Medium — NEW — Status and observation omit coverage, power needs, costs, patrol window

**Evidence (probe/source).** `get_security_status` returned only `controls`, `alarms`, `openAlarms`, `theftDeterrenceFactor` (`src/farmbench/tools/registry/farm-security.ts:117-122`). `SECURITY_CONTROLS` coverage/power/persistence/cost (`src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS:17-46`) is not exposed by any tool; `listTools()` shows no security catalog tool. `buildObservation` merges `securityAlerts` only (`src/farmbench/engine/observe.ts:918`).

**Fix.** Extend the `get_security_status` result with, per control, `{coverage, powerRequired, powered: powerAvailable(state), persistenceDays, daysRemaining}` for controls and a `patrolDaysRemaining` field, computed from `lastPatrolYearIndex`/`lastPatrolDay`; optionally add a `get_security_catalog` entry to `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` that publishes `SECURITY_CONTROLS` and camera profile costs. Add a `security` view in `src/farmbench/engine/observe.ts#buildObservation` with factor, patrol recency, and powered-coverage summary so a text-only agent can act before a theft night.

## FS-06 — Medium — NEW — Camera deterrence silently expires with wear

**Evidence (probe).** After buying a camera, factor was `0.25`; after eight days condition was `92`. Because `installedSecurityCameras` requires `conditionPct > 0` (`src/farmbench/engine/automation-assets.ts#installedSecurityCameras:306-314`) and `useAutomationAsset` decrements condition nightly (`src/farmbench/engine/automation.ts:200-220`), deterrence drops to `1` around day 100 without a `service_automation` call. No alert surfaces this.

**Fix.** Add an automation-wear alert in `src/farmbench/engine/observe.ts#buildObservation` when a security camera's `conditionPct <= 20`, naming `service_automation` as the enabling tool (follow the `crewHint`/`pendingInputs` pattern in `lat.md/tools.md#Agent tools#Observations`). Optionally make `theftDeterrenceFactor` degrade proportionally with condition instead of stepping to zero at `conditionPct === 0`, so a worn camera is visibly weaker rather than absent.

## FS-07 — Medium — NEW — Security spend is not repaid by avoidable loss

**Evidence.** Probe costs: controls `$6,050`, camera `$4,000`, patrol `$12/use`, investigation `$8`. Best reachable factor `0.25 * 0.395 * 0.9 ≈ 0.089` reduces the `$25` deterred leg by at most ~`$22.80`, while the undeterred `$400` leg (FS-03) is unavoidable and seed 1 has no theft at all (FS-02).

**Fix.** After FS-02/FS-03 are fixed, calibrate theft exposure/severity so the expected annual avoidable loss can exceed a reasonable security budget, and add a regression test comparing hardened vs unhardened NAV on a theft-active seed. Part of this needs external economic data and a product decision, consistent with the standing caveat in `lat.md/agent-readiness.md#Agent readiness audits` about fixed-cost/yield calibration and the missing profitability floor; do not invent arbitrary constants.

## FS-08 — Low — NEW — No neighbour effects or reactive alarm trigger

**Evidence.** `grep` for alarm/patrol/security in `src/farmbench/engine/community.ts` returns nothing; `raiseSecurityAlarm` has no engine caller outside its tool handler. `lat.md/community-welfare.md#Community and welfare#Community standing` describes complaint-driven standing only.

**Fix.** If alarms/patrols are meant to affect neighbours, call `adjustNeighbourStanding`/`recordNeighbourComplaint` (`src/farmbench/engine/community.ts`) from the alarm/patrol handlers with bounded deltas and a notice. Separately, add a seeded world trigger that raises alarms on a theft night so investigation is reactive rather than a self-imposed `$8` expense; otherwise document that alarms are agent-authored role-play and remove the economic expectation.

## Verified working (no fix needed)

- All five security tools registered and reachable in phase M/A/E (`*` for the read), with expressible fallback schemas: `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`.
- Real ledger settlement for controls, patrols and investigations via `paySecurity` (`src/farmbench/engine/farm-security.ts#paySecurity:113-131`).
- Correct multiplicative deterrence, power gating, seven-day patrol decay and `Math.max(0.05, Math.min(1, ...))` bounds (`src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:324-355`).
- Deterrence-scaled night posting with cash cap and balanced `losses`/`cash` entries (`src/farmbench/engine/finance/transfers-night.ts#theftNight:100-146`).
- Bounded state with invariants (`src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`); the only invariant failure found is the FS-01 id collision, not the record-shape checks.
