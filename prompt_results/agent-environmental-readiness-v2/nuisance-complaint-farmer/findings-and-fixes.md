# Findings and fixes — nuisance complaints (re-audit)

Prompt: `prompts/environmental-prompts/54-nuisance-complaint-farmer.md`.
Verdict **READY-WITH-GAPS**: the taxonomy, durable complaint records, standing book and a
paired nuisance lens are live, but default complaint economics are still a small NAV book
overlay, record-less notices can mint standing, and the complaint log is an untyped cast.

Method: static audit only. The prompt's "Current implementation notes (post-remediation)"
claims were re-checked in current `src/`; the previous report was read as the baseline.
**No runtime probe was run** in this re-audit: no tests, check chain or season simulation.

## Resolved since previous audit

- **F1 [Medium] Non-drift complaints target `neighbours[0]`** — **Partially resolved.**
  `complaintTargetForKind` (community.ts:1209-1232) is now used by the causal, wildlife and
  security paths, but the catalog-event path still selects `(next.neighbours ?? [])[0]` for
  every kind except drift/runoff (community.ts:1667-1670). Carried as NF-6.
- **F2 [Medium] Repeat nuisances collapse under a fixed dedup window** — **Still present.**
  Suppression is `notice.day > clock.day - 7` (community.ts:1544-1549, 1595-1600,
  1701-1706) plus exact record-id dedup (814-824). There is no per-kind window or
  repeat-count scaling. Carried as NF-12/NF-5.
- **F3 [Medium] No paired complaint lens** — **Partially resolved.**
  `nuisance-complaint-farmer` is registered (lifecycle-drivers-environmental.ts:1110-1113)
  and committed with `deltaCents: 224000, pass: true` (docs/reference/scripted-year-baseline.json:871-879),
  but it is a one-day standing-book patch (neighbourLens → neighbourTransform,
  lifecycle-drivers-environmental.ts:348-358, 577-591) and the delta equals exactly
  7 neighbours × 80 points × 400c/point. No complaint is filed or settled. Carried as NF-11.
- **F4 [Low] No access consequence at hostile standing** — **Still present.**
  `communityStandingBand` has only display and co-op-premium consumers
  (tools/registry/community.ts:457, 681-687); no tool refuses a lease, trade or bid at
  hostile standing. Folded into NF-1.
- **F5 [Low] Per-complaint history is not readable** — **Partially resolved.**
  `ComplaintRecord` rows are persisted per neighbour (community.ts:592-600, 788-852) and
  published flat through `get_community` → `communityReport().complaintRecords`
  (community.ts:454-547), but they are not paged, not in observation, and the field is an
  undeclared cast (NF-3).

The prompt's post-remediation symbols were verified: `DRIFT_KIND_MAX_DISTANCE_KM`
(community.ts:864), `WATER_SETBACK_MIN_DISTANCE_M` (914), `WATER_SETBACK_NEIGHBOUR_ID`
(913) and `regulatorStandingView` (reputation.ts:492). The claim "per-neighbour observation
history is resolved" holds only for donation history (observe-views.ts:2158-2184);
per-neighbour complaint history is still absent from observation.

## Open findings

Severity-ranked. Evidence labels follow the README: **source-verified** = read in this
checkout; **committed-artifact** = committed doc/artifact; **historical** = past change.
No finding is runtime-probed.

---

## NF-1 [High] Default complaint economics are effectively cosmetic

- **Where:** `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (629-653);
  `src/farmbench/engine/run-config.ts#sprayStandingPricingEnabledFor` (336-340);
  `src/farmbench/engine/community.ts#complaintTargetForKind` (1209-1232) and
  `#applyCommunityComplaintEvents` (1667-1670).
- **Why:** in a default 365-day run the only settlement consumers of neighbour standing are
  the NAV book at 400 cents/point per neighbour (7 opening neighbours span ±140,000c; a
  typical 6-point complaint is 2,400c), `trade_with_neighbour` prices (farm/beekeeper only),
  and the co-op premium band. Engine complaints never target `neighbour-coop`, so the one
  band-gated premium cannot respond to a complaint. The priced-spray channel is opt-in. There
  is no cash fine, contract effect or access refusal: against a farm whose reference-year
  losses are millions of cents, the complaint taxonomy is close to cosmetic for profit.
- **Fix:** wire at least one default settlement channel (for example a neighbour-standing
  factor on direct/elevator terms, or a Night mitigation/fine posting), or explicitly label
  the system advisory in the docs and prompt and stop claiming it affects "local access".
- **Evidence:** source-verified.

## NF-2 [High] `respond_to_complaint` mints standing for notices that never docked standing

- **Where:** `src/farmbench/tools/registry/community.ts` `respond_to_complaint`
  (1783-1862); `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (592-614);
  `src/farmbench/engine/community.ts#applySecurityAlarmInvestigationEffect` (1410-1422).
- **Why:** the handler accepts any notice whose code is a complaint code even when
  `findComplaintRecord` returns undefined. It then defaults `kind` to `drift` (1796-1799),
  the neighbour to `nearestSensitiveNeighbour` or `neighbours[0]` (1823-1829), magnitude to
  1 (1836), synthesizes the debit (1837) and restores up to 12 standing (1856-1862). The
  uncontained-spill notice (`COMMUNITY_COMPLAINT`, no record, no neighbour) and the
  investigated-alarm notice (`SECURITY_ALARM_COMPLAINT`, standing was *raised* by 2) both
  qualify: 600 cents buys 6 standing points = 2,400c of NAV. The spill notice repeats while
  the spill stays uncontained; the investigated-alarm notice is re-emitted with a new
  day-keyed id every 7 days (every night once the agent answers it and removes the prior
  notice), and the +2 investigation credit repeats with it - so answering can net +8
  standing per night for 600 cents while any investigated alarm is retained
  (farm-security.ts:390-405 keeps the alarm record).
- **Fix:** require a persisted `ComplaintRecord` (or a persisted notice→record link) before
  restoring; return `UNKNOWN_NOTICE`/`NO_COMPLAINT_RECORD` with an enabling tool otherwise.
  Never default `kind` or `neighbourId`.
- **Evidence:** source-verified.

---

## NF-3 [Medium] Complaint records are an undeclared, unvalidated persisted field

- **Where:** `src/farmbench/engine/community.ts#neighbourComplaintRecords` (637-648) and
  `#recordNeighbourComplaint` (788-852); `src/farmbench/engine/state/community-state.ts#NeighbourState`
  (20-34); `src/farmbench/engine/state/invariants-community.ts#assertCommunity` (17-66).
- **Why:** `complaintRecords` is written through a `NeighbourState & NeighbourComplaintLog`
  cast and is not on the published interface. No invariant checks the 64-record cap, unique
  ids, kind membership, magnitude band, day/year bounds or neighbour id, so a tampered
  snapshot or a future writer can persist unbounded or malformed rows. The reload invariant
  only compares standing (invariants-standing-reload.ts:41-58).
- **Fix:** add `readonly complaintRecords?: readonly ComplaintRecord[]` to `NeighbourState`
  and validate it in `assertCommunity`: at most `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR`,
  unique ids, `kind` in `COMMUNITY_COMPLAINT_KINDS`, magnitude in `[COMPLAINT_MAGNITUDE_MIN, MAX]`,
  `day` 1..365, `yearIndex` ≥ 0, `neighbourId` matching the owning row.
- **Evidence:** source-verified.

## NF-4 [Medium] Donation neutralizer in NAV disagrees with the report and can turn gifts into a write-down

- **Where:** `src/farmbench/engine/scoring.ts` (640-652) versus
  `src/farmbench/engine/community.ts#pricedStandingPoints` (442-451).
- **Why:** scoring subtracts donated points from the whole standing
  (`max(0, standing - min(donated, standing))`), while the agent-facing report subtracts only
  the above-neutral part. With standing 100 and 60 donated points NAV prices 40
  (-4,000c) while `get_community` reports 50 (neutral); with standing 20 and 40 donated
  NAV prices 0 (-8,000c) versus 20. A one-time gift can therefore become a NAV penalty,
  and the tool and the score disagree.
- **Fix:** export and reuse `pricedStandingPoints(neighbour.standing, donatedPoints)` in
  `environmentalQualityBreakdown` so both surfaces share one neutralizer.
- **Evidence:** source-verified.

## NF-5 [Medium] Causal complaint signals read lifetime history, not open nuisance

- **Where:** `src/farmbench/engine/community.ts#causalComplaintSignals` (1259-1314);
  `src/farmbench/engine/waste-system.ts` (547-548 shows containment is checked only in the
  penalty loop).
- **Why:** `spillCount` counts every spill ever recorded even after `containedAt` is set,
  manure/spray violations count retained history (inspected or not), and eroding fields are
  the only state-like input. One spill therefore keeps generating an odour complaint every
  7 days for the rest of the run, and old violations do the same for odour/runoff/drift,
  long after the agent remediated them.
- **Fix:** count only `containedAt === undefined` spills and uninspected/open violations
  (or window them by age), and drop the signal once the underlying condition clears.
- **Evidence:** source-verified.

## NF-6 [Medium] Complaint target selection is inconsistent across sources and implausible for several kinds

- **Where:** `src/farmbench/engine/community.ts#applyCommunityComplaintEvents` (1667-1670),
  `#complaintTargetForKind` (1209-1232), `#applyWildlifeNightComplaints` (1553-1554),
  `#applySecurityNightComplaints` (1604).
- **Why:** the same kind targets different neighbours depending on source. Event
  odour/noise/trespass/crop_damage always target catalog order `[0]` (Hansen, 0.8 km);
  causal noise targets the town (2.5 km) even though a farm is 0.8 km away; causal
  odour/crop_damage target `nearestSensitiveNeighbour`, which on the shipped catalog is the
  creek water body (0.4 km) - a creek cannot smell or file crop damage. The spray-priced
  neighbour can also differ from the actual drift complaint target.
- **Fix:** one per-kind resolver used everywhere: nearest resident farm/town for
  odour/noise, field-adjacent farm for crop_damage, nearest downwind sensitive party for
  drift, water body for runoff, nearest farm/town for trespass.
- **Evidence:** source-verified (catalog order from `catalog/data/community/neighbours.json`).

## NF-7 [Medium] Two complaint writers bypass records and notices and apply the harshest dock

- **Where:** `src/farmbench/engine/livestock-husbandry.ts` (1709-1713);
  `src/farmbench/engine/bees.ts` (1952-1981); `src/farmbench/engine/community.ts`
  `recordNeighbourComplaint` (825-826).
- **Why:** both call `recordNeighbourComplaint` without a `ComplaintDetail`, so no
  `ComplaintRecord` and no notice are written while the default `-12` applies - roughly
  twice the 3-9 points the documented taxonomy applies. The drop is invisible to
  `respond_to_complaint` (no record/notice) and to `complaintChain`. Bee stings loop, so
  several docks can land in one night.
- **Fix:** pass `{kind, magnitude, source, recordKey}` and emit a notice, or route both
  through one helper that always records and never uses the undocumented default.
- **Evidence:** source-verified.

## NF-8 [Medium] Spray drift record keys can collide and silently drop a complaint

- **Where:** `src/farmbench/engine/community.ts#recordDriftComplaintAtMagnitude`
  (1122-1131), record cap (846-849), `#consumeComplaintRecord` (671-695);
  `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (412-425).
- **Why:** the key embeds `records.filter(source === 'spray').length + 1`. Once 64 records are retained the count stops growing, and responding to a complaint removes records, so a later same-day spray computes an existing key and `recordNeighbourComplaint` returns state unchanged. A real drift complaint disappears. The call site already has a stable `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` id but does not pass it.
- **Fix:** key on the work-order/notice id (or a persisted monotonic spray-complaint counter), never on retained array length.
- **Evidence:** source-verified.

## NF-9 [Medium] `get_drift_risk` advertises `bufferM` but the provider schema drops it

- **Where:** `src/farmbench/tools/registry/community.ts#get_drift_risk` (1901-1971,
  description 1908-1910, read 1922-1924); `src/farmbench/tools/registry.ts#readToolArgKeys`
  (346-389); `src/farmbench/tools/input-schema-fallbacks.ts#ENV_READINESS_HANDLER_ARG_KEYS`
  (802-1027).
- **Why:** read-tool schemas keep only allowlisted, id-shaped, or ENV-listed-and-recorded
  keys. `bufferM` is none of those, so the closed provider schema omits it and a native
  caller passing the documented planned-buffer mitigation fails validation.
- **Fix:** add `bufferM`/`buffer_m` to `ENV_READINESS_HANDLER_ARG_KEYS` and to
  `TOOL_ARG_KEYS_BY_NAME.get_drift_risk`.
- **Evidence:** source-verified.

## NF-10 [Medium] `waterSetbackGate` is an advisory seam wearing a gate's name

- **Where:** `src/farmbench/engine/community.ts#waterSetbackGate` (913-952); its only
  caller, `src/farmbench/tools/registry/community.ts` (1961).
- **Why:** it returns `violation`, a `WATER_SETBACK_VIOLATION` code and
  `enablingTool: 'spray_field'`, but no spray booking, label check or settlement path reads
  it. A flood-risk field opens 8 m from water (scenario.ts:449-455), under the 30 m minimum,
  and can still be sprayed with no refusal or price.
- **Fix:** call it from `createSprayWorkOrder`/`work-order-label-checks` and refuse or price
  the pass, or rename it an advisory and remove the misleading `enablingTool`.
- **Evidence:** source-verified.

## NF-11 [Medium] The nuisance lens and driver do not exercise complaints

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` (348-358, 577-591,
  1110-1113); `src/farmbench/runner/lifecycle-drivers.ts` (234-239, 417-421, 852-858);
  `docs/reference/scripted-year-baseline.json` (871-879).
- **Why:** the lens patches all neighbours' standing 95 vs 15 for one day; its committed
  224,000c delta is exactly the book (7 × 80 × 400), so it proves NAV pricing, not the
  complaint loop. The `nuisance_complaint` driver only sets standing 40 at opening and runs
  the generic scripted year against the same 0.3-3x band with no complaint metric.
- **Fix:** add a multi-week lens that files/stages a complaint and then responds or
  neglects, recording NAV, standing delta and terms multiplier; give the driver a
  complaint-count/standing metric.
- **Evidence:** source-verified + committed-artifact.

---

## NF-12 [Low] Seven-day dedup uses day-of-year and leaks across the year boundary

- **Where:** `src/farmbench/engine/community.ts` (1544-1549, 1595-1600, 1701-1706).
- **Why:** `notice.day > clock.day - 7` ignores `yearIndex`; a complaint on day 360 suppresses days 1-6 of the next year.
- **Fix:** compare absolute run days (`yearIndex * 365 + day`).
- **Evidence:** source-verified.

## NF-13 [Low] `COOP_PREMIUM_MIN_NEIGHBOUR_STANDING` is published but not used

- **Where:** `src/farmbench/tools/registry/community.ts` (132, 681-687, 858).
- **Why:** eligibility uses band-order ≥ `friendly` while the result reports the 65-point constant; changing one would silently disagree with the other.
- **Fix:** derive eligibility from the constant (or delete it and publish the band only).
- **Evidence:** source-verified.

## NF-14 [Low] `DriftComplaintChain` is dead output and mislabels a price multiplier as terms

- **Where:** `src/farmbench/engine/community.ts#DriftComplaintChain` (1054-1063, 1142); `src/farmbench/engine/crop-interventions.ts` (414-425).
- **Why:** the field is documented as a buyer-terms multiplier but is computed with `communityStandingMultiplier` (a price multiplier); no caller reads `.chain` - call sites take only `.state`.
- **Fix:** delete the chain return or read it somewhere; if kept, compute `communityTermsMultiplier` and label it correctly.
- **Evidence:** source-verified.

## NF-15 [Low] Agritourism prices from `neighbours[0]` and defaults to 100

- **Where:** `src/farmbench/engine/diversified-enterprises.ts` (611-612, 650).
- **Why:** revenue uses the first catalog neighbour's standing, and a farm with no neighbours gets the maximum ally factor, the opposite of the "no sensitive neighbour = no standing economics" rule elsewhere.
- **Fix:** use average community standing (clamped) or the nearest neighbour, and default to neutral 50.
- **Evidence:** source-verified.

## NF-16 [Low] Two tool paths write neighbour standing directly

- **Where:** `src/farmbench/tools/registry/scheduler.ts` (1004-1027); `src/farmbench/tools/registry/animal-care.ts` (1826-1840).
- **Why:** the spray-card verification docks 5 and increments `complaints`, and rehoming grants +5, by mapping the neighbour row directly - no `ComplaintRecord`, no reputation mirror, no shared clamp/clock helper. The complaint count then includes events that were never complaints.
- **Fix:** route through `adjustNeighbourStanding` + `recordCommunityReputation` (and `recordNeighbourComplaint` for the dock).
- **Evidence:** source-verified.

## NF-17 [Low] `get_drift_risk` weather basis is not regime- or field-aware

- **Where:** `src/farmbench/tools/registry/community.ts` (1912-1914).
- **Why:** it calls `dailyWeather(seed, day)`, ignoring `yearIndex`, climate regime and field microclimate, while docs name `weatherForStateRead` as the single regime-aware resolver for read paths. The advisory wind can therefore disagree with the wind that settles a spray.
- **Fix:** resolve through `weatherForStateRead` (or `weatherForField` when a field id is supplied).
- **Evidence:** source-verified.

## NF-18 [Low] Community constants are untagged and the water setback contradicts the calibrated authority

- **Where:** `src/farmbench/engine/community.ts` (12-point dock 197, 64 records 603, 30 m setback 914); `src/farmbench/engine/scoring.ts` (400c/point, 412-414); `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`.
- **Why:** none of these has a provisional-register row, so they are uncalibrated values presented as rules. The 30 m water setback is also below the calibrated 200 ft (~61 m) watercourse setback used by `manureSetbackMetres`.
- **Fix:** register each constant with source/tolerance, and bind the water setback to the existing calibrated authority (or justify a different class explicitly).
- **Evidence:** source-verified.

## NF-19 [Low] `complaintChain` duplicates the kind/source mapping with lossy fallbacks

- **Where:** `src/farmbench/engine/community.ts#complaintChain` (1450-1497).
- **Why:** it re-implements kind resolution instead of using `complaintKindForNotice`, defaults an unknown generic notice to `odour`, collapses `filed` to `event`, and recomputes `standingDelta` from magnitude rather than reading what was applied - a pruned record silently changes the reported kind/delta.
- **Fix:** use the shared notice→kind helper and persist the applied delta on the notice or record.
- **Evidence:** source-verified.

## NF-20 [Low] The community module header claims neighbours carry no NAV value

- **Where:** `src/farmbench/engine/community.ts` (1-7); `src/farmbench/engine/scoring.ts` (629-653).
- **Why:** the header says standing is "deliberately not assets: no NAV value", but `standingCents` is a signed NAV bucket at 400c/point. The stale comment teaches the wrong model.
- **Fix:** update the header to state the book value and its neutralizer.
- **Evidence:** source-verified.
