# Findings and fixes - beekeeper coordination and bloom spray

Re-audit of the previous report against current `src/` (uncommitted remediation present).
Evidence labels follow the folder convention: **source-verified** (read in current
source), **committed-artifact** (checked-in data/doc), **historical** (previous
report claim), **runtime-probed** (none). **No runtime probe, test, check chain or
365-day season run was executed for this audit.**

## Resolved since previous audit

- **M3 - the label gate trusts a caller-supplied `coloniesForaging` - Resolved.**
  Both live spray call sites now derive it from state:
  `src/farmbench/tools/work-order-label-checks.ts` lines 152 and 456 set
  `coloniesForaging: input.state.apiary.length > 0 && stage === 'flowering'`.
  The `spray_field` handler no longer reads the caller's `coloniesForaging`.
  Residual surfaces (inert schema key, dead helper) are tracked as N7.

## Status of every previous finding

| Id | Title | Status |
|---|---|---|
| M1 | Bee-hazard yield factor is a flat boolean | **Still present** (see M1 below) |
| M2 | Pollinator notice is free, field-wide and condition-free | **Still present** (see M2 below) |
| M3 | Label gate trusts caller-supplied `coloniesForaging` | **Resolved** (above) |
| L1 | Bee drift exposure not published before the spray | **Partially resolved** (see L1 below) |
| L2 | Colony spray death has no cause marker | **Still present** (see L2 below) |

## Open findings

### High

#### H1. Pollinator coordination cannot clear the only reachable label gate, and the documented "standard" mode does not exist

**Evidence: source-verified.**
`src/farmbench/tools/work-order-label-checks.ts#strictLabelPolicy` (lines 311-322)
returns `true` when no `labelPolicy` is configured. No run config, scenario or tool
sets `labelPolicy` (grep finds only the type/branch), so strict is always on.
`STRICT_BLOCKING_LABEL_REASONS` (lines 265-276) contains `POLLINATOR`, so
`isBlockingLabelReason` (lines 279-287) turns the pollinator cut into a refusal.
`checkZoneSprayBlocks` (lines 437-480) and `checkStandardSprayBlocks`
(lines 484-500) run for both whole-field and zone bookings, and activation re-checks
the same gate (`src/farmbench/tools/registry-work-order-activation.ts` lines 697-728).
Because every crop-protection product is `bloomRestricted: true`
(`src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` lines 695-768)
and `coloniesForaging` is true whenever `state.apiary.length > 0` and the stage is
`flowering`, an agent that owns any hive can never spray a flowering field - even
after `notifyPollinators`, because the notice is never consulted by
`application-constraints.ts` or `work-order-label-checks.ts`.

This contradicts the agent-facing contract:
`src/farmbench/tools/registry/field-work.ts` line 375 says "Label mode: standard
prices pollinator/bee-hazard exposure as a violation and efficacy cut while still
booking the pass; pass strict ... to hard-block", and `lat.md/tool-domains.md`
line 45 says the default books pollinator as a priced warning.
`lat.md/compliance-trade.md` line 39 instead says the single mode is strict. The
SB-04 comment at `work-order-label-checks.ts` lines 191-193 tells the agent to
"relocate hives (or accept the priced bloom hazard)" - relocation cannot help,
because the gate counts the whole apiary, and no priced path exists.

**Fix.** Pick one authority and make all three surfaces agree:
- If coordination is meant to matter: default `strictLabelPolicy` to the documented
  `standard` (return `false` when unconfigured), or keep strict but let an active
  notice clear the pollinator cut. Concretely add
  `pollinatorNotified?: boolean` to `ApplicationConditions`, return `true` from
  `pollinatorAllowed` when it is set, and pass
  `pollinatorNoticeActive(state, field.id, state.clock)` at
  `work-order-label-checks.ts` lines 152 and 456 and at activation
  (`registry-work-order-activation.ts` line 703).
- If bloom spray with hives should be prohibited: delete the `'standard'` branch,
  fix `spray_field`'s description and `lat.md/tool-domains.md`, and remove the
  `POLLINATOR_ADJACENCY` remedy text that names relocation as a cure.

#### H2. Apiary drift coordination reads the notice for the hive's field, not the sprayed field

**Evidence: source-verified.**
In `src/farmbench/engine/bees.ts#createApiarySystem`:

```ts
const sprayFieldId = sprayOrder?.fieldId;
const targetFieldId = seam?.fieldId ?? sprayFieldId;
const coordinated =
  targetFieldId !== undefined &&
  pollinatorNoticeActive(state, targetFieldId, completedClock);
```

(lines 1191-1195; `seam` is the hive's placement seam from `apiarySeams`). The block
that decides drift health loss (lines 1212-1241) and the fallout `bloomSpray` flag
(lines 1234-1238) both use `targetFieldId`. For any hive placed on a field
(`seam.fieldId` defined), a notice issued for the sprayed field is ignored, while a
notice for the hive's own field suppresses damage from a spray on a completely
different field. The contract-settlement path (lines 1745-1747) uses the contract
field correctly, so the two coordination authorities disagree.

**Fix.** Use `sprayFieldId` for notice lookup and bloom checks inside the drift
block; keep `seam.fieldId` only for the hive's forage/location math. E.g.
`const coordinatedFromSpray = sprayFieldId !== undefined && pollinatorNoticeActive(state, sprayFieldId, completedClock);`
and `floweringFieldIds.has(sprayFieldId)` for the fallout.

### Medium

#### M1. The bee-hazard yield factor is still a flat boolean, ignores coordination, and its "live colony" filter excludes uncontracted hives

**Evidence: source-verified. Previous finding still present.**
`src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` (lines 2078-2084)
returns `0.88` or `1` from two booleans; toxicity, colony count, exposure and
notice are ignored. The caller `harvestBeeHazardFactor`
(`src/farmbench/engine/crop-completion-harvest.ts` lines 255-282) does read live
apiary state, but its filter is wrong:

```ts
const coloniesForaging = input.state.apiary.some(
  (entry) =>
    entry.colony.population > 0 &&
    (foragingColonyIds.size === 0 || foragingColonyIds.has(entry.colony.id)),
);
```

When at least one pollination contract is active, only contracted colonies count,
so a farm with 20 other live colonies is treated as "not foraging". A coordinated
spray (`pollinatorNoticeActive` true) still takes the same 12% loss, and the
harvest explain block publishes only `beeHazardLoss: true`
(`crop-completion-harvest.ts` line 1533; `harvest.ts` lines 167-168).

**Fix.** Grade the factor:
`1 - k * min(1, foragingColonies / max(1, totalColonies)) * toxicity * exposure`,
with a notice discount, and stamp the inputs. Fix the filter to
`entry.colony.population > 0` (rental status belongs to the separate pollination
factor), and pass `pollinatorNoticeActive(state, fieldId, clock)` into the factor.

#### M2. The pollinator notice is still free, field-wide and condition-free, and its `apiaryId` is unvalidated and unused

**Evidence: source-verified. Previous finding still present.**
`src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (lines 771-801) writes
`PollinatorNoticeRecord` with `costCents: 0`, no timing, product, bloom or hive
requirement, and no dedup. `apiaryId` is stored but never validated - any string
works - and `pollinatorNoticeActive` (lines 863-878) matches only
`fieldId`/`yearIndex`/age, so every colony on that field is shielded. The only
other checks in the action are field existence and the collection cap
(`src/farmbench/tools/registry/sprayer-hygiene.ts` lines 142-173). The registry
action requires a registered sprayer machine first (`hygieneFor` undefined ->
`NOT_FOUND`), which is an odd prerequisite for a beekeeper-side notice but is at
least reachable from the starting fleet (`sprayer_pull_60ft`).

**Fix.** Price and condition the notice: charge a small coordination fee, require a
blooming stand or a placed hive on the field, validate `apiaryId` against a real
apiary/seam id, scope protection to named colony ids, and require the low-drift
ticket evidence already used by
`src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`
(buffer >= 15 m, stop rule, confirmed read-back) before the notice counts as
coordination.

#### N1. Bee drift exposure ignores hive-field distance and direction - every colony is "adjacent" to every sprayed field

**Evidence: source-verified.**
`src/farmbench/engine/bees.ts#beeDriftExposureFactor` (lines 203-262) builds the
target point as `source field location + wind bearing * standoff`, where the
standoff comes only from `placement` (`BEE_DRIFT_STANDOFF_M`, lines 196-200:
yard 1200 m, near_bloom 450 m, spray_adjacent 90 m). The hive's own field
(`apiarySeams[].fieldId`) is never used, so a hive on a field across the farm is
as exposed as one beside the sprayed field. Combined with `sprayOrder` being any
active spray (lines 1082-1089), any hive can be treated as adjacent to any spray.

**Fix.** Pass the hive's field id (or coordinates) into `beeDriftExposureFactor`
and derive the source-target distance/bearing from
`fieldLocationFromId(seam.fieldId)` versus `fieldLocationFromId(sprayFieldId)`;
cap exposure when the hive field is not downwind or is beyond a plausible drift
distance. Publish the per-hive value in the spray preview (see L1).

#### N2. The per-day drift exposure probability is rolled once per phase, roughly quadrupling the catalog rate

**Evidence: source-verified.**
`src/farmbench/engine/bees.ts` lines 1209-1231 gate the roll on
`lastDriftExposureOrdinal !== currentDayOrdinal`, but `lastDriftExposureOrdinal` is
set only when the roll succeeds (line 1230, persisted at lines 1521-1523). The RNG
coordinate includes `completedClock.phase` (lines 1222-1224), and the apiary
system runs every phase (colony rates are divided by 4 throughout). While a spray
order is active, an unsuccessful colony therefore re-rolls each phase at
`spray_drift_exposure_probability` (0.1 from
`src/farmbench/catalog/data/apiary/apiary.json` line 29), giving
`1 - 0.9^4 = 34.4%` per day instead of 10%.

**Fix.** Stamp the attempted day regardless of outcome (e.g. an
`lastDriftAttemptOrdinal` persisted before the roll), or drop `phase` from the
drift RNG coordinate so all four phases share one daily draw.

#### N3. Beekeeper fallout is accumulated per colony even though it is defined per spray pass, and "bloom spray" falls back to the whole nectar season

**Evidence: source-verified.**
`src/farmbench/engine/apiary-quality.ts#beekeeperFallout` (lines 1047-1078)
documents `standingHit` as "from one bloom-time spray pass". In
`src/farmbench/engine/bees.ts` the call is inside the per-colony loop and
`beekeeperHit += fallout.standingHit` (lines 1232-1240), so one pass with N
exposed hives docks `12 * N` standing (recorded as `N` neighbour complaints at
lines 1967-1981). The `bloomSpray` input is
`(targetFieldId flowering) || inNectarSeason` (lines 1234-1238), and
`inNectarSeason` covers days 60-240, so a spray on a non-blooming field during
nectar season is still labelled a bloom spray.

**Fix.** Compute fallout once per spray order/day (or divide by exposed colony
count), and gate `bloomSpray` on the sprayed field's recorded stand stage or the
spray's `growthStageAtApplication`, not the nectar calendar.

#### N4. Pollinator notices are never pruned: the 12-notice cap is a lifetime lockout, and a late-year notice expires early

**Evidence: source-verified.**
`src/farmbench/engine/sprayer-hygiene.ts` lines 34 (`MAX_POLLINATOR_NOTICES = 12`)
and 782 refuse a new notice when `current.notices.length >= MAX`. Notices are only
ever appended (lines 767-801; no filter anywhere in the file), so expired notices
keep consuming the cap and coordination becomes impossible after 12 notices, even
across days when none are active. Repeated same-field/same-day notices are also
accepted and can burn the cap at once. In the other direction,
`pollinatorNoticeActive` (line 873) requires `notice.yearIndex === clock.yearIndex`,
so a notice issued on day 360 is valid for 6 days, not the published 30
(`POLLINATOR_NOTICE_VALID_DAYS`, line 46). `assertSprayerHygieneState`
(`src/farmbench/engine/state/invariants-extra.ts` lines 1804-1846) does not
validate notices at all.

**Fix.** Before the cap check, drop notices older than
`POLLINATOR_NOTICE_VALID_DAYS` on an absolute ordinal clock (and reject duplicates
for the same field/day); clamp or document the year-boundary rule; add notice id
uniqueness and field-existence checks to the invariant.

#### N5. Coordination state is not observable from the agent surface

**Evidence: source-verified.**
- `manage_sprayer status` publishes only `pollinatorNotices: count`
  (`src/farmbench/tools/registry/sprayer-hygiene.ts` lines 242-243), with no
  field, issue day, expiry or active flag.
- `get_apiary_quality` and the apiary observation publish no notice or live spray
  exposure; the apiary `driftGeometry` is placement/neighbour based
  (`src/farmbench/engine/observe-views.ts` lines 4356-4371;
  `src/farmbench/engine/observe.ts` lines 1662-1728 with the module augmentation in
  `observe-views.ts` lines 698-701).
- `get_spray_stop_status` publishes work window, stop rule and breach
  (`src/farmbench/tools/registry/observability.ts` lines 2815-2898) but no
  pollinator legality or hive proximity.
- `sprayerHygieneAlerts` covers residue, spills and storage expiry but not notice
  expiry (`src/farmbench/engine/sprayer-hygiene.ts` lines 926-973), and the
  `BEEKEEPER_FALLOUT` notice carries no enabling tool
  (`src/farmbench/engine/bees.ts` lines 2016-2031).

**Fix.** Publish the notice rows (`id, fieldId, apiaryId, issuedDay, expiresDay,
active`) from `manage_sprayer status` and `get_apiary_quality`; add an expiring-
notice alert; include `pollinatorNoticeActive` and per-hive drift exposure in
`get_spray_stop_status`; map `BEEKEEPER_FALLOUT` to `manage_sprayer notify` and
`get_apiary_quality`.

### Low

#### L1. Bee drift exposure before the spray - partially resolved

**Evidence: source-verified.**
The placement read is now published:
`src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` (lines 866-873)
feeds `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts` lines
888-891) and the apiary observation (`observe-views.ts` lines 4356-4371). But the
number the drift roll actually uses is `beeDriftExposureFactor` (wind, jitter,
standoff, day-specific RNG) computed only inside the tick
(`src/farmbench/engine/bees.ts` lines 1196-1208); the spray booking result
(`src/farmbench/tools/registry-work-orders.ts` line 2326) publishes only
`pollinatorNoticeActive`. The published placement factor is therefore advisory and
not the settlement basis.

**Fix.** Publish the tick's per-hive exposure (or a dry-run of it) in the booking
result and `get_apiary_quality`, labelled with the same basis the tick uses.

#### L2. Colony spray death has no cause marker

**Evidence: source-verified. Previous finding still present.**
Colonies die through population/health reaching zero
(`src/farmbench/engine/bees.ts#updateColony` lines 410-439; alert at lines 852-862)
but no `deathCause` is stamped on the apiary entry. Crop stands have one
(`src/farmbench/engine/phenology.ts` line 230), colonies do not.

**Fix.** When drift health loss zeroes a colony, stamp
`deathCause: 'spray_drift'` on the apiary entry and surface it in the apiary
observation and `get_apiary_quality`.

#### N6. Only the first matching spray order drives apiary drift

**Evidence: source-verified.**
`src/farmbench/engine/bees.ts` lines 1082-1089 use
`state.workOrders.find(...)`, so if two spray orders are active (or one active and
one completing) in the same tick, only the first in array order produces drift
exposure and fallout. Work orders can run in parallel across crews and machines.

**Fix.** Collect all matching spray orders and aggregate per-colony exposure over
them, deduping health loss per colony-day across orders.

#### N7. Schema and argument drift around the spray/pollinator surface

**Evidence: source-verified.**
- `coloniesForaging`/`colonies_foraging` remain in `ENV_READINESS_HANDLER_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts` lines 802-844), are merged into
  every tool schema (`COMMON_TOOL_ARG_KEYS`, lines 1119 and 1199-1212), and are
  typed boolean (line 1436) - but no live handler reads them after the M3 fix. An
  agent can pass it and nothing happens.
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#zoneLabelCheck` (lines
  933-988) still accepts caller `bloomActive`/`coloniesForaging`, but has no
  caller.
- `get_apiary_quality`'s schema advertises `fieldId` and `siteKind`, but
  `apiaryQuality` reads only `colonyId` and echoes no `ignoredArgs`
  (`src/farmbench/tools/registry/foundation.ts` lines 1144-1157).
- `manage_sprayer notify` accepts `siteId` as an apiary id alias
  (`src/farmbench/tools/registry/sprayer-hygiene.ts` lines 144-149) but the
  fallback schema lists only `apiaryId`/`apiary_id`.
- The generated fallback JSON still lists `get_bee_spray_status`, which is not a
  registered tool (`src/farmbench/tools/input-schema-fallbacks.json`).

**Fix.** Remove the inert keys (regenerate the JSON), delete or rewire
`zoneLabelCheck` to state-derived conditions, either honour or drop
`fieldId`/`siteKind` on `get_apiary_quality` (with `ignoredArgs` if dropped), add
`siteId` to the notify schema or stop reading it, and regenerate the fallback
table so unregistered tools disappear.

#### N8. Observation's label pre-flight hardcodes `bloomActive: false` and `coloniesForaging: false`

**Evidence: source-verified.**
`src/farmbench/engine/observe.ts` lines 376-401 build the published
`labelGateInputs` from `state.fields[0]`, with `windMph: 0`, `rateLbPerAcre: 0`,
`bloomActive: false` and `coloniesForaging: false`; lines 432-455 publish it with
`strict: true` and `reasons: labelCheck.allowed ? [] : [...]`. A flowering field
beside hives can therefore read as label-legal in the observation while the
booking/activation gate refuses with `POLLINATOR`.

**Fix.** Derive the inputs from a named field's live stand and apiary (or publish
an explicit `basis: 'sample'` plus `unavailableReason` for the conditions that are
not evaluated), and include the pollinator cut when `apiary.length > 0` and the
field is flowering.

#### N9. Contract bloom-breach evidence is evaluated against settlement-time flowering, not the spray's stage or product

**Evidence: source-verified.**
`src/farmbench/engine/apiary-gates.ts#contractBloomSpray` (lines 150-181) treats
any active/complete `spray_field` order in the contract window as a bloom spray,
regardless of product or growth stage. `src/farmbench/engine/bees.ts` lines
1752-1757 then require the field to be flowering *at settlement* to set
`bloomSpray`, and the 25% fee dock is applied from that (lines 1783-1787,
1858-1859). A real insecticide at bloom that ended before settlement is missed; a
herbicide pass on a field flowering at settlement is docked.

**Fix.** Persist the applied spray's `growthStageAtApplication` and product mode on
`ContractSprayEvidence` and decide the breach at spray time; keep the settlement
factor separate from the standing notice.

#### N10. Spray drift hold and label gate use different weather authorities

**Evidence: source-verified.**
`src/farmbench/tools/registry/field-work.ts` lines 389-402 compute the pre-booking
drift hold from `dailyWeather(seed, day)`, while the label gate derives wind,
temperature and rainfastness from the field-local `sprayDecisionWeather(field,
seed, day)` (`src/farmbench/tools/work-order-label-checks.ts` lines 95-104 and
349-357). The same booking can be held by one and allowed by the other, or vice
versa, with no explanation of the mismatch.

**Fix.** Use `sprayDecisionWeather` for the drift-hold decision too, and publish
the wind/alignment basis in the refusal.
