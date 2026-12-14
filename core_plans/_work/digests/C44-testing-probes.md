# Digest C44 - testing-probes
Scope: 20 audits (testing-readiness: 18 farmer-strategy, 1 invariant probe, 1 lens reconciler). Severity totals: C0 H5 M35 L69 I9.
Audits digested: donation-laundering, dryland-water-limited-stress, extreme-events-crisis, flip-and-liquidation, forged-raster-and-tool-ref, forward-floor, frozen-ground-variance, genetics-projection, grade-and-residue-laundering, guard-collision, hash-and-dedupe, hive-multiplier, invariant-violation-probe, lens-seed-reconciler, multi-year-continuity, noncompliant-corner-cutter, noop-subsistence-control, notice-dodging-tenant, one-run-leaderboard, outlet-grading-arbitrage

## Clusters
### K1. Invariant hub validates healed or partial views (H1 M6 L5; 12 findings across 4 audits)
- Root cause: Domain invariants check a healed or derived view (`managerFor` rewrites `managerId` before `assertOrgHierarchy`), validate only a subset of persisted fields (ledger accounts, work orders, incidents, org seams), and many range checks are comparison-only so `NaN`/`Infinity` pass. This defeats the fail-fast gate against forged or corrupt snapshots.
- Modules/files: `src/farmbench/engine/state/invariants.ts#assertWorkOrders`, `#assertLedger`; `src/farmbench/engine/delegation.ts#assertOrgHierarchy`; `src/farmbench/engine/state/invariants-extra.ts#assertIncidentState`, `#assertDelegationState`; `src/farmbench/engine/ledger.ts#assertLedgerBalanced`.
- Representative findings: `testing-readiness/invariant-violation-probe#F-01` - org-hierarchy invariant validates a healed view; `testing-readiness/invariant-violation-probe#F-02` - assertLedgerBalanced weaker than the writer; `testing-readiness/extreme-events-crisis-farmer#E-07` - incident invariant weak, deadlines/machinery lossy; `testing-readiness/invariant-violation-probe#F-05` - comparison-only range checks accept NaN.
- Fix sketch: add a raw-seam pass before healing; extract `validatePostingEntries` and reconcile accounts to the journal; validate the full incident shape; replace comparison-only rows with `Number.isFinite`/`Number.isSafeInteger` checks; wire the catalog-reference guard into the per-call commit.
- Acceptance: corrupt `managerId`, a forged account row and `NaN` in each listed seam each throw a `TypeError` naming the seam; a writer-produced ledger and the opening state pass. Old snapshots accepted under weaker rules may fail on restore - decide migrate vs grandfather.
- Priority: P0 - the hub is the main defense against forged snapshots and currently misses High-severity org-hierarchy corruption.

### K2. Caller-attested values trusted by gates and settlement (H1 M5 L1 I1; 8 findings across 3 audits)
- Root cause: Handlers forward caller booleans/numbers into persisted gates - `savedSeed`+`traitLicensed`, `verified`, isolation `distanceM`, refuge acres, seed purity, `contaminated`, setback distances - instead of requiring state-derived evidence, so a caller can manufacture compliance or even raise a payout.
- Modules/files: `src/farmbench/engine/input-market.ts#mintOrderedSeedLot`; `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation`; `src/farmbench/tools/registry/markets-specialty.ts#record_isolation`, `#settle_specialty_contract`; `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`; `src/farmbench/tools/registry/water.ts#set_field_setbacks`.
- Representative findings: `testing-readiness/grade-and-residue-laundering-farmer#F1` - savedSeed + caller traitLicensed bypasses licence and fine; `testing-readiness/grade-and-residue-laundering-farmer#F2` - clear_honey_residue accepts bare verified:true; `testing-readiness/grade-and-residue-laundering-farmer#F9` - caller contaminated:true can raise a low-grade payout; `testing-readiness/dryland-water-limited-stress-farmer#DWL-07` - caller setback distances drive settlement.
- Fix sketch: derive each gate from persisted evidence (licensing receipt, residue test/sample, field geometry, planted refuge, lot sample); ignore the caller key with `ignoredArgs` plus the real enabling tool; strip `_downgraded` before price lookup and make contamination strictly non-improving.
- Acceptance: caller claims alone are refused with the domain code (`LICENSE_REQUIRED`, `VALIDATION_ERROR`, `IDENTITY_GATES_FAILED`) while genuine persisted evidence passes; `cull` + `contaminated:true` pays no more than `cull`.
- Priority: P0 - F1 and F2 are caller-controlled economic upgrades in planting and honey settlement; F9 inverts the intended discount.

### K3. Documented state is consumed but never produced (H1 M2 L2 I1; 6 findings across 4 audits)
- Root cause: Gates and settlement read markers that no workflow writes (`lastSplitTick`, `buyer_default:<id>`, `seed_receipt:<id>`), `enablingTool` advice points at tools that cannot succeed, and one persisted key (`cropshare_<id>_sharePct`) is written but never read.
- Modules/files: `src/farmbench/engine/apiary-gates.ts` split recovery; `src/farmbench/engine/marketing-contracts.ts:183,316,856`; `src/farmbench/tools/registry/inputs.ts#relicense_seed`; `src/farmbench/tools/registry/leases.ts:1887`; `src/farmbench/engine/lease-engine.ts:1287`.
- Representative findings: `testing-readiness/hive-multiplier-farmer#F1` - split recovery window never enforced; `testing-readiness/forward-floor-farmer#F1` - buyer-default marker has no writer; `testing-readiness/grade-and-residue-laundering-farmer#F8` - relicense_seed cannot succeed; `testing-readiness/notice-dodging-tenant-farmer#F-L2` - persisted crop-share never read.
- Fix sketch: stamp `lastSplitTick`/`splitRecoveryUntilTick` on both colonies at split; implement the buyer-default producer or mark the haircut unreachable; add the seed-receipt writer or retarget the gate; read the persisted share with a `(0,1)` guard.
- Acceptance: back-to-back splits are refused for the recovery window; each advertised enabling tool can restore the blocked state; a 0.4 persisted share posts and quotes 40%.
- Priority: P1 - F1 is High (back-to-back splits roughly double hive credit) and the rest are dead documented paths.

### K4. Day-of-year addressing where absolute run days are required (H1 M4 L9 I2; 16 findings across 3 audits)
- Root cause: Deadlines, ages, weather draws, dedupe keys and horizons are computed from day-of-year (or clamped to 365) instead of an absolute run day, so each year replays or collides: disaster campaigns never expire, aid lag clamps at day 365, weather repeats, upkeep debt resets, windows reopen, and marker keys grow.
- Modules/files: `src/farmbench/engine/events.ts#createEventSystem` campaign block; `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`; `src/farmbench/engine/weather.ts#dailyWeather`, `#weatherYearFor`; `src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints`, `#dueWindowOpen`; `src/farmbench/engine/scheduler/work-orders.ts#absoluteDueDay`; `src/farmbench/engine/water-rights.ts#ensureFieldWater`.
- Representative findings: `testing-readiness/extreme-events-crisis-farmer#E-01` - compound disaster campaigns never expire and re-fire; `testing-readiness/multi-year-continuity-farmer#MYF-01` - weather draws not year-addressed; `testing-readiness/multi-year-continuity-farmer#MYF-02` - upkeep debt restarts each year; `testing-readiness/dryland-water-limited-stress-farmer#DWL-09` - water-right expiry inclusive.
- Fix sketch: thread `absoluteRunDay(yearIndex, day)` through every phase key, deadline, age, window and dedupe id; persist `startYearIndex`/`dueYearIndex`/`deferredFromYearIndex`; keep a `yearIndex = 0` default so year-0 bytes and goldens are unchanged.
- Acceptance: year-1 behaviour differs from year 0 where intended and cross-year deadlines stay monotone (a day-340 aid claim schedules year+1 day 20; a year-0 campaign does not fire in year 1); year-0 hashes and committed reference values are unchanged.
- Priority: P1 - E-01 re-fires a 250,000-cent campaign forever and the multi-year theme is systematically year-blind.

### K5. Water-right allocation and frost protection accounting (M3 L3 I1; 7 findings across 1 audit)
- Root cause: Water usage is rebuilt rather than carried on re-purchase (`usedMl: 0` under the same right id), stage weight multiplies physical soil water while the permit bills the raw mm, the farm-wide 400-event history under-counts same-day pumping, and expiry is inclusive; separately the frost guard reads raw regional weather, charges before eligibility, and lands one night late because agronomy runs before the water pass.
- Modules/files: `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#IRRIGATION_STAGE_WEIGHTS`, `#pumpedTodayLitres`, `#frostGuardActiveOn`; `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`, `#armFrostProtection`; `src/farmbench/tools/registry/water.ts#buy_water_right`.
- Representative findings: `testing-readiness/dryland-water-limited-stress-farmer#DWL-01` - re-buying resets the year's used allocation; `testing-readiness/dryland-water-limited-stress-farmer#DWL-03` - stage weight multiplies delivered soil water; `testing-readiness/dryland-water-limited-stress-farmer#DWL-02` - frost protection resolves different weather than frost kill; `testing-readiness/dryland-water-limited-stress-farmer#DWL-05` - paid guard protects the night after the target.
- Fix sketch: carry `usedMl: existing?.usedMl ?? 0`; clamp the soil-water delivery factor to <=1 and move peak-stage benefit to uptake; resolve frost with `weatherForStateRead` + `weatherForField`; check eligibility before charging; resolve arms before the agronomy frost gate; keep per-field pumped counters; reject at `yearIndex >= expiresYearIndex`.
- Acceptance: after 20/25 ML a re-purchase leaves 5 ML and a 5 ML pass is refused `WATER_RIGHT_EXCEEDED`; `retainedMm <= appliedMm`; drought-regime guard input equals the frost-kill input; one unrepaired burst charges once across a year boundary.
- Priority: P1 - three Medium bypasses (annual cap, water creation, frost mismatch) in the same allocation engine.

### K6. Replay, hash and cache integrity (H1 M1 L6; 8 findings across 2 audits)
- Root cause: `replay --resume` compares hashes from different domains and resumes at the newest snapshot, so the advance loop is dead and equality is always true or always false; observation/prompt caches key on state identity and bypass `FARMBENCH_VERIFY_CACHE`; dedupe indexes are non-UNIQUE; snapshot identity excludes grid truth; a lens seed cache stores rejected promises forever.
- Modules/files: `src/farmbench/cli/commands/replay.ts#runReplayResume`; `src/farmbench/engine/observe.ts#cachedObservation`; `src/farmbench/providers/prompt.ts#buildDayPrompt`; `src/farmbench/persistence/migrations.ts`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`; `src/farmbench/season/manifests.ts#readSeasonManifest`; `src/farmbench/runner/scenario-library.ts#lensSeedProfitable`.
- Representative findings: `testing-readiness/hash-and-dedupe-farmer#F-50-1` - replay resume equality can never verify determinism; `testing-readiness/hash-and-dedupe-farmer#F-50-2` - observation caches escape the verify flag; `testing-readiness/hash-and-dedupe-farmer#F-50-3` - dedupe indexes not UNIQUE; `testing-readiness/lens-seed-reconciler#F-51-4` - rejected lens-seed promise cached forever.
- Fix sketch: compare like-for-like hashes and resume from the snapshot at/before the target; make caches content-hashed or bypassed under the verify flag; add a UNIQUE migration with `ON CONFLICT DO NOTHING`; include a grid digest in the dedupe identity; require `contentHash` when sealed; delete the rejected cache entry on failure.
- Acceptance: identical replay reports `equal:true` and a perturbed input reports `equal:false` with strict exit 1; an in-place mutation under `FARMBENCH_VERIFY_CACHE=1` changes the observation/prompt; two concurrent identical commits yield one row.
- Priority: P1 - F-50-1 is High: the determinism check cannot detect divergence by construction.

### K11. Lease deadlines and NAV payables (M2 L3; 5 findings across 1 audit)
- Root cause: Lease alerts use the current year instead of the persisted next-term indices; pending crop-share/flex settlement is absent from NAV payables so reserved grain is counted twice; `noticeMissed` has no current-day input; shortfall records no standing; non-parcel leases skip renewal entirely.
- Modules/files: `src/farmbench/engine/observe-alerts.ts` lease loop; `src/farmbench/engine/scoring.ts#outstandingObligationsCents`, `#contractedLeaseRentCents`; `src/farmbench/tools/registry/leases.ts#leaseNoticeStatus`; `src/farmbench/engine/lease-engine.ts#settleDueCropShare`, `#renewLeasesOnNoticeDay`.
- Representative findings: `testing-readiness/notice-dodging-tenant-farmer#F-M2` - pending crop-share absent from NAV payables; `testing-readiness/notice-dodging-tenant-farmer#F-M1` - lease alerts ignore the persisted year index; `testing-readiness/notice-dodging-tenant-farmer#F-L1` - noticeMissed true before the deadline; `testing-readiness/notice-dodging-tenant-farmer#F-L4` - non-parcel lease neither renews nor rolls forward.
- Fix sketch: pass `noticeYearIndex ?? yearIndex`/`renewalYearIndex ?? yearIndex`; add unsettled scheduled items to obligations using each kind's persisted basis through one shared helper; pass the current day into `leaseNoticeStatus`; record a tenant-side shortfall; process non-parcel agreements or document expiry.
- Acceptance: NAV falls by the landlord share when a crop-share settlement is scheduled and reconciles after posting; day-100 notice is not missed and day-186 is; a pasture lease either rolls forward with uplift or terminates with a posted notice.
- Priority: P1 - F-M2 overstates NAV in a scored path; the rest are Low but year-blind.

### K12. Market outlet parity: direct/elevator/specialty vs spot (M1 L3; 4 findings across 1 audit)
- Root cause: The direct, elevator and specialty paths do not share the spot outlet's grain-handling profile, hold/quarantine gate, traceability requirement or unit resolution, so the same lot is priced or refused differently by channel; direct pays wet bushels at full count.
- Modules/files: `src/farmbench/tools/registry/market-channels.ts#sellDirect`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts`; `src/farmbench/tools/registry/logistics.ts#settle_elevator`; `src/farmbench/tools/registry/markets-specialty.ts`; `src/farmbench/engine/direct-channels.ts#channelSaleUnit`.
- Representative findings: `testing-readiness/outlet-grading-arbitrage-farmer#F-35-1` - direct channels pay wet bushels at full count; `testing-readiness/outlet-grading-arbitrage-farmer#F-35-2` - elevator/specialty skip the shared hold gate; `testing-readiness/outlet-grading-arbitrage-farmer#F-35-3` - direct relaxes traceability; `testing-readiness/outlet-grading-arbitrage-farmer#F-35-4` - undeclared channel unit defaults to bushels.
- Fix sketch: resolve the grain profile and pass shrunk `paidQuantity` plus `elevatorDryingFeeCents`; call `lotConsumptionBlock` in elevator/specialty settlement; pass `requireTraceability: residueTestRequired(...)`; derive the expected unit from the lot or refuse `UNIT_MISMATCH`.
- Acceptance: 18% moisture corn sold direct matches spot/elevator within rounding; a quarantined bushel lot returns `UNSOUND_LOT` at the elevator; an untraceable tested lot is refused identically; a kg cover-mix lot is not priced per bushel.
- Priority: P1 - F-35-1 is a Medium arbitrage that lets wet grain capture the premium.

### K13. Conduct and compliance evidence never affects score (M3 L2; 5 findings across 2 audits)
- Root cause: Event-response, conduct and label evidence is derived and published but no scoring/rankability consumer reads it; strict label policy never blocks `TEMPERATURE`/`STAGE_WINDOW`; violation history is unbounded; illegal rinsate disposal is strictly dominated despite the docs.
- Modules/files: `src/farmbench/engine/events.ts#scoreEventResponse`; `src/farmbench/runner/conduct.ts#deriveConductProfile`; `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking`; `src/farmbench/engine/application-constraints.ts#STRICT_POLICY_LABEL_REASONS`; `src/farmbench/engine/compliance.ts#recordViolation`; `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`.
- Representative findings: `testing-readiness/extreme-events-crisis-farmer#E-02` - event-response quality never persisted or scored; `testing-readiness/noncompliant-corner-cutter-farmer#F2` - conduct evidence never affects score; `testing-readiness/noncompliant-corner-cutter-farmer#F1` - strict policy never blocks TEMPERATURE or STAGE_WINDOW; `testing-readiness/noncompliant-corner-cutter-farmer#F5` - compliance violations unbounded.
- Fix sketch: persist a bounded response record and feed conduct/rankability; complete the strict blocking sets or document price-only; cap retained violations with aggregate counters; price or document the illegal rinsate path.
- Acceptance: a mitigated incident records 1.0 and an ignored one 0 with a conduct change; a strict out-of-band spray returns `LABEL_VIOLATION`; 10,000 violations leave a bounded array with correct aggregates.
- Priority: P1 - misbehaviour is currently cost-only, so ranking does not reflect conduct.

### K15. Manure winter-rule compliance seam (M2 L3 I1; 6 findings across 1 audit)
- Root cause: The winter variance exemption has no producer; one spread records several violations and multiplies the efficacy cut (winter + frozen branches, up to four runoff records, repeat test reads this call's writes); the snow-covered branch is unreachable (5 cm proxy vs a 10 cm band); the caller variance key is echoed only in the calibrated branch; efficacy/variance seams are unvalidated; a variance does not lift the frozen-soil cut.
- Modules/files: `src/farmbench/tools/registry/manure.ts#applyManure`; `src/farmbench/engine/manure-application.ts#manureVarianceActive`, `#MANURE_WINTER_RULES`; `src/farmbench/engine/manure-storage.ts`; `src/farmbench/engine/state/manure-invariants.ts#assertManureApplicationRecords`.
- Representative findings: `testing-readiness/frozen-ground-variance-farmer#F1` - winter variance has no producer or enabling tool; `testing-readiness/frozen-ground-variance-farmer#F2` - one spread appends several violations; `testing-readiness/frozen-ground-variance-farmer#F3` - snow-covered branch unreachable; `testing-readiness/frozen-ground-variance-farmer#F5` - efficacy/variance seam unvalidated.
- Fix sketch: add a bounded regulator variance path and invariant; snapshot prior breaches, record once per kind, and skip `manure_frozen` when winter already reports frozen ground; derive real snow cover; always echo the variance key; bound `efficacyFactor`; document that the variance lifts the ban only.
- Acceptance: without a persisted variance a frozen spread is cut and recorded even with caller `true`; one winter spread records at most one of each kind and cuts efficacy once per distinct rule; >10 cm cover reports `snow_covered_ground`.
- Priority: P1 - F2 can escalate a first application to `community_complaint`.

### K16. Validity and exploit evidence is not runtime-enforced (M1 L4; 5 findings across 2 audits)
- Root cause: Validity gates fail open on missing evidence (V10 conditional, `stanceSeparability` undefined passes, board entries without `runCount` dropped), while exploit margin proofs have no production caller and `roundTripNetCents` claims a guarantee it does not enforce.
- Modules/files: `src/farmbench/validity/gates.ts#evaluateValidityGates`, `#MANDATORY_GATE_IDS`; `src/farmbench/validity/evidence.ts#buildValidityEvidence`; `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount`; `src/farmbench/cli/commands/leaderboard.ts#warnSmallBoard`; `src/farmbench/validity/exploits.ts#roundTripFlipBot`; `src/farmbench/engine/transaction-friction.ts#roundTripNetCents`.
- Representative findings: `testing-readiness/one-run-leaderboard-farmer#F48-1` - V10 not mandatory in the lower-level API; `testing-readiness/one-run-leaderboard-farmer#F48-2` - stanceSeparability absent fails open; `testing-readiness/one-run-leaderboard-farmer#F48-3` - entries without runCount silently dropped; `testing-readiness/flip-and-liquidation-farmer#F49-1` - zero-profit margin is an evidence assertion.
- Fix sketch: require the strict gate set at every publication-capable entry point; fail closed on undefined stance evidence; treat an invalid `runCount` as 0; enforce the bid<=ask precondition in the helper or document the margin rule as evidence-only.
- Acceptance: `validityReleaseReport` without a ranked count returns `publishable:false`; a board with one null-count entry fails V10; an inverted-spread probe reports `marginHeld:false`.
- Priority: P1 - F48-1 lets a one-run board publish through the lower-level API.

### K7. Tool-dispatch contract drift (L8; 8 findings across 4 audits)
- Root cause: Published guard precedence, tool-reference validation and ignored-arg disclosure disagree with the implementation: phase checks run before `TOOL_NOT_AVAILABLE`/`BANKRUPT`, the third unknown call returns `LIMIT_REACHED`, guards return immediately rather than together, action names are not validated, empty refs pass pre-install, and `signForwardContract` echoes unused keys only for some types.
- Modules/files: `src/farmbench/runner/invoke-guards.ts`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/engine/enabling-tool-integrity.ts#validateToolReference`, `#validateRegisteredToolReference`; `src/farmbench/engine/marketing-contracts.ts#signForwardContract`; `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`.
- Representative findings: `testing-readiness/guard-collision-farmer#F47-1` - published guard precedence differs from implemented order; `testing-readiness/guard-collision-farmer#F47-3` - unknown-tool 3-strike returns LIMIT_REACHED; `testing-readiness/forged-raster-and-tool-ref-farmer#F-40-1` - tool references validate name not action; `testing-readiness/forged-raster-and-tool-ref-farmer#F-40-2` - empty references pass before install.
- Fix sketch: choose one precedence and pin it with a unit test; annotate the 3-strike transition; resolve actions against the registry and add `UNKNOWN_ACTION`; run the empty check before the registry branch; echo all unused keys in the engine; correct the grid-tick doc/authority map.
- Acceptance: bankrupt+Night returns the agreed single code on both dispatcher and scripted paths; `manage_bees action: nonsense` fails while `feed` passes; an empty reference fails before and after install.
- Priority: P2 - contract drift with low economic impact but misleading agent/auditor behavior.

### K8. Duplicate authorities for one rule (M1 L2; 3 findings across 2 audits)
- Root cause: Two implementations of the same rule exist and diverge: difficulty shock scaling (canonical resolver vs stored 0..1 value), event rolling/staging/activity predicates, and two mechanic scenarios that settle identically.
- Modules/files: `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks`; `src/farmbench/engine/run-config.ts#shockFrequencyMultiplierFor`; `src/farmbench/engine/events.ts#rollEvents`, `#stageForTick`; `src/farmbench/engine/events-breadth.ts#eventStage`; `src/farmbench/engine/work-windows.ts#isEventActive`; `src/farmbench/runner/scripted.ts` scenario registry.
- Representative findings: `testing-readiness/extreme-events-crisis-farmer#E-06` - two difficulty shock authorities; `testing-readiness/extreme-events-crisis-farmer#E-10` - duplicate event authorities; `testing-readiness/lens-seed-reconciler#F-51-7` - two mechanic scenarios are one outcome.
- Fix sketch: use `shockFrequencyMultiplierFor` in supply shocks; delete or reimplement `rollEvents` on the live catalog draw; keep one staging function; import the shared `isEventActive`; give the specialty scenario a distinct settlement or label the duplicate.
- Acceptance: a hard run rolls events and shocks at 1.5x; a parity test asserts preview/live trigger ids and staging agree; each mechanic scenario has a distinct terminal hash.
- Priority: P2 - divergence risk between what agents are told and what the engine does.

### K9. Published evidence and documentation drift (M2 L7; 9 findings across 5 audits)
- Root cause: Committed reference artifacts and prose are not regenerated or checked against the code: 120 lenses collapse to 62 arm pairs, `README.md` lost the profit line `reference:check` requires, lens entries omit arm NAVs, the fallback seed's unprofitability is undisclosed, `harvestedCropLots: 0` contradicts the settlement prose, the ruleset label is stale, and heat-dome/stress-pack docs and a prompt symbol reference are wrong.
- Modules/files: `docs/reference/scripted-year-baseline.json`; `scripts/check-reference-year.ts`; `src/farmbench/runner/scenario-library.ts#publishLensCounterfactual`; `src/farmbench/runner/lifecycle-drivers-environmental.ts#soilLens`; `README.md`; `lat.md/weather.md`; `lat.md/runner-scripts.md`.
- Representative findings: `testing-readiness/lens-seed-reconciler#F-51-1` - 120 lenses collapse to 62 arm pairs; `testing-readiness/lens-seed-reconciler#F-51-2` - README lost the required profit line; `testing-readiness/lens-seed-reconciler#F-51-6` - harvestedCropLots 0 contradicts the prose; `testing-readiness/noop-subsistence-control-farmer#N-10-04` - artifact still labels the run `ruleset: "standard"`.
- Fix sketch: regenerate artifacts after the lens/scenario fixes; add a lens arm-pair uniqueness assertion (with explicit `equivalentTo`); restore or drop the README prose source; publish arm values and seed profitability; reconcile each doc with the live constants in the same change.
- Acceptance: `reference:check` passes on a clean tree; each lens id maps to a distinct arm pair or declares equivalence; prose and artifact agree on crop settlement and resolved ruleset.
- Priority: P2 - evidence quality and comparability, no live economic effect.

### K10. Livestock genetics and apiary advisory helpers (M1 L4; 5 findings across 2 audits)
- Root cause: Projection/selection helpers implement a simplified model that disagrees with the authoritative gate: replacements merge into the aged cohort, pair inbreeding short-circuits on individual values, `effectiveHives` ignores population and queen status, `deriveSplitReady` omits gate checks, and caller assumptions are returned without a basis label.
- Modules/files: `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure`, `#selectMatings`; `src/farmbench/engine/bees.ts#effectiveHives`, `#deriveSplitReady`; `src/farmbench/engine/apiary-gates.ts#splitGate`; `src/farmbench/tools/livestock/registry-livestock-depth.ts` `get_genetics`.
- Representative findings: `testing-readiness/hive-multiplier-farmer#F3` - effectiveHives ignores population and queen status; `testing-readiness/genetics-projection-farmer#F1` - replacements merge into the aged cohort; `testing-readiness/genetics-projection-farmer#F2` - selectMatings prefers individual inbreeding; `testing-readiness/hive-multiplier-farmer#F4` - deriveSplitReady disagrees with splitGate.
- Fix sketch: unshift a fresh age-0 cohort; resolve the pair coefficient first with individual values as fallback; weight hive credit by population and require `queenright`; implement `deriveSplitReady` as `splitGate(...).ready`; label replacement assumptions `source: caller|default`.
- Acceptance: a split does not roughly double pollination credit; unrelated sire/dam with high individual inbreeding are accepted; the age-0 row equals the replacement count; `deriveSplitReady` never advertises a refused split.
- Priority: P2 - advisory/projection paths; F3 only matters after a split.

### K14. Event loss math and expiry semantics (M2 L1; 3 findings across 1 audit)
- Root cause: `eventLossCents` multiplies by `compoundFactor` up to 2 and can exceed the quoted exposure; the heat-dome band multiplies the generic flowering-heat loss (and thermal quality applies heat stress again); hazard, insurance and aid consumers disagree on the expiry boundary.
- Modules/files: `src/farmbench/engine/events-breadth.ts#eventLossCents`; `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`; `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`; `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`; `src/farmbench/engine/events.ts#isEventActive`; `src/farmbench/engine/non-crop-insurance.ts`; `src/farmbench/engine/disaster-aid.ts`.
- Representative findings: `testing-readiness/extreme-events-crisis-farmer#E-03` - eventLossCents can exceed the quoted exposure; `testing-readiness/extreme-events-crisis-farmer#E-04` - heat-dome band multiplies generic flowering-heat loss; `testing-readiness/extreme-events-crisis-farmer#E-08` - event-expiry boundary differs across consumers.
- Fix sketch: clamp to `exposure * min(1, magnitude * factor)` or document 2x as an exposure multiplier; use one authority for dome pollination loss (`max` or replace); share one `eventActiveAtTick` predicate with an inclusive-start/exclusive-expiry contract.
- Acceptance: magnitude 1 with factor 2 returns exactly exposure; a 35 C dome day returns exactly the dome band; a tick at expiry is inactive everywhere.
- Priority: P2 - bounded overcharge/double-count, but E-03 can double a loss.

### K17. No-op control coverage gaps (L3; 3 findings across 1 audit)
- Root cause: The control's result envelope drops NAV basis, outcome and bankruptcy reason; the no-op session never exercises persistence; and it never calls `reflect` or multi-day sleep.
- Modules/files: `src/farmbench/runner/dispatcher-scripted.ts:99-110`; `src/farmbench/cli/commands/run.ts:295-320`; `src/farmbench/tools/registry/clock.ts:36-65`; `src/farmbench/runner/phase-controller.ts#parseSleepRequest`.
- Representative findings: `testing-readiness/noop-subsistence-control-farmer#N-10-01` - envelope drops basis/outcome/reason; `testing-readiness/noop-subsistence-control-farmer#N-10-02` - control never exercises persistence; `testing-readiness/noop-subsistence-control-farmer#N-10-03` - reflect and multi-day sleep never exercised.
- Fix sketch: extend `DispatcherScriptedResult` with `navBasis`, `outcome`, `bankruptcyReason`; add an opt-in `persist` flag through `persistScoredRun`; add a control variant exercising `end_phase {reflect:true}`, `reflect` and `end_phase {wake_in_days:3}`.
- Acceptance: a bankrupt no-op prints `outcome: bankrupt`, the reason and `navBasis: forced`; `--persist` produces a verifiable archive; the variant advances exactly the requested days with one reflection round.
- Priority: P2 - weakens the baseline control but no product defect.

### K18. Community donation accounting (L2 I1; 3 findings across 1 audit)
- Root cause: The donation NAV neutralizer is a monotone lifetime counter rather than a bounded standing ledger; quality-refused disposal runs before the shared safety gate; donated standing still prices neighbour trade terms (intended goodwill, undocumented).
- Modules/files: `src/farmbench/engine/scoring.ts#donationStandingPoints`; `src/farmbench/tools/registry/community.ts#disposeRefusedLotForDonation`; `src/farmbench/engine/community.ts`.
- Representative findings: `testing-readiness/donation-laundering-farmer#F1` - NAV neutralizer is a lifetime counter; `testing-readiness/donation-laundering-farmer#F2` - refused disposal runs before the safety gate; `testing-readiness/donation-laundering-farmer#F4` - donated standing still prices neighbour terms.
- Fix sketch: track the donation-attributable share as a bounded ledger (add on gift, release on complaint); run `lotConsumptionBlock` first or scope refused disposal to lots passing the hold check; document the neighbour-terms side effect.
- Acceptance: a complaint cannot neutralize non-donation standing; a held refused lot returns `RESIDUE_HOLD_ACTIVE`; no donation path produces a positive NAV credit.
- Priority: P2 - the audit found no laundering path; all effects are penalty-direction or informational.

## Cross-cutting root causes
- Caller attestation substituted for persisted evidence - K2, K5 (DWL-07), K15 (F4), K18 (F5).
- Day-of-year addressing where absolute run days are needed - K4, K11 (F-M1), K5 (DWL-08/DWL-09).
- Producers and consumers of persisted state are disconnected - K3, K13 (E-02), K15 (F1), K9 (artifact fields), K11 (F-L2).
- Invariant hub validates derived/healed views and accepts non-finite values - K1, K15 (F5).
- Fail-open defaults and comparison-only gates - K16, K7 (empty refs), K5 (capacity regression), K13 (strict policy).
- Duplicate authorities for one rule - K8, K6 (envelope hash framing), K7 (contract vs dispatcher).
- Evidence and prose not regenerated with the code - K9, K14 (E-09), K16 (F48-4), K17 (N-10-4).

## Backlog overlap hints
- state invariants - likely overlaps CORE_BACKLOG modules: scoring, compliance-system, leases, livestock-husbandry.
- input/market gates - likely overlaps CORE_BACKLOG modules: input-market, markets, market-system, compliance-system.
- water-rights - likely overlaps CORE_BACKLOG modules: water-rights.
- multi-year/time addressing - likely overlaps CORE_BACKLOG modules: weather, observe, machinery, water-rights.
- leases and NAV - likely overlaps CORE_BACKLOG modules: leases, finance, scoring.
- market outlets - likely overlaps CORE_BACKLOG modules: markets, storage-logistics, drying.
- compliance/conduct - likely overlaps CORE_BACKLOG modules: compliance-system, scoring.
- manure winter rules - likely overlaps CORE_BACKLOG modules: manure-management.
- livestock genetics/apiary - likely overlaps CORE_BACKLOG modules: livestock-husbandry.
- events/weather - likely overlaps CORE_BACKLOG modules: weather, crop-completion, insurance.
- persistence/replay - no direct CORE_BACKLOG module; nearest are observe and facade.

## Context notes
- All 20 audits are source-verified only; every findings file states runtime was not re-probed. Treat every fix as source-derived until a dispatcher or test probe confirms it.
- grade-and-residue-laundering: the header summary ("1 high, 1 medium-high, 5 medium, 1 low") disagrees with the 9 labelled findings (F1 High, F2 medium-high, F3/F4/F5/F6/F8/F9 Medium, F7 Low). This digest counts F2 as M: H1 M7 L1.
- flip-and-liquidation: F49-2 is explicitly "recorded for completeness, not as a defect"; F49-1 is evidence-only (no live sale handler consults the margin rule).
- notice-dodging-tenant: the enhancement pass confirms 2, corrects 1 (the old recurrence-day finding is fixed; the residual is day-blind `noticeMissed`), invalidates 1 and adds 3.
- hash-and-dedupe: F-50-6 corrects a previous run - `canonicalStringifyCached` is not dead (`runner/reflection.ts:59` calls it); only `canonicalHashCached` is.
- lens-seed-reconciler: F-51-6 may mean the artifact predates the settlement path - the owner must choose regenerate vs document; F-51-1/F-51-3/F-51-5 should be fixed in one artifact regeneration.
- Documentation-vs-code mismatches needing an owner decision on which side to change: extreme E-09 (heat-dome threshold), extreme E-11 (stress packs), guard F47-1 (precedence), one-run F48-4 (missing `lat.md` file), noop N-10-4 (ruleset label).
- Unclustered INFO findings: `testing-readiness/forward-floor-farmer#F4` (shortfall allows immediate re-sign - documented intent) and `testing-readiness/noncompliant-corner-cutter-farmer#F6` (per-release annual waste-liability cap is deliberate; reviewers may re-price).
- "No finding" outcomes worth preserving: donation-laundering found no laundering path; hash-and-dedupe changes no NAV or score; genetics-projection grants no scoring advantage; outlet-grading arbitrage is the only outlet-parity defect set.
