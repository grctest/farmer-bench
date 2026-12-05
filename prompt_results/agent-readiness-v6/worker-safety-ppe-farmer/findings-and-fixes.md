# Findings and fixes — worker safety PPE (46)

Severity: Critical > High > Medium > Low. Every finding: exact fix (file:symbol)
+ proposed positive and negative regression. All source-verified unless noted.

## WSP-A (High) — Bin gates auto-pass; no oxygen/harness/observer authority

Evidence: `resolveBinEntrySafety` oxygen defaults to 21 (engine/bin-entry.ts:62–68)
and `binEntrySafety` has no writer in src (grep: only declaration :14 and read
:60); harness = any PPE line (:76–79); observer = any healthy employed worker
(:81–88); crust is caller-only (:91).

Fix: in engine/bin-entry.ts#resolveBinEntrySafety require, for an allowed
entry: harnessLotId persisted (remove any-PPE branch, or restrict to a new
`fall_harness` PPE profile), standbyObserverId persisted to a named employed
worker, and oxygen from a persisted probe record — add a `probe_bin` action
(in tools/registry/storage.ts or operations.ts) that writes
`extendedSystems.binEntrySafety` from a seeded/engine reading (never caller
numbers). Crust: derive from lot moisture/wetHoldingHours already persisted,
not caller boolean. Keep ignoredArgs echo for forged keys.

Regression (+): probe writes O₂ 19.5 → bin_entry ENTRY_DENIED with oxygen
reason, no incident charge via storage path parity (see WSP-B).
Regression (−): no probe/harness/observer → ENTRY_DENIED listing all three
missing prerequisites with enablingTools; crustedGrain:false from caller
cannot override wet lot (moisture-derived crust denies).

## WSP-B (High) — bin_entry vs manage_storage enter_bin settlement parity

Evidence: operations.ts:635–690 (UNKNOWN_LOT reject-only-here, empty-lot OK,
denied→5,000c incident, allowed→guarded exposure) vs storage.ts:711–731 +
bin-entry.ts:160–217 (no incident, no exposure, OK for unknown lot,
`UNKNOWN_LOT` declared :171 never returned).

Fix: make both handlers call one shared function — extend
engine/bin-entry.ts#performBinEntry to (a) return UNKNOWN_LOT for
missing/empty lotId, (b) record the safety incident on denial via
engine/safety.ts#recordSafetyIncident, (c) append exactly one owner exposure
with state-derived guarded flag; remove the inline duplicate logic in
tools/registry/operations.ts#bin_entry and the dispatcher double-append for
this tool (runner/dispatcher.ts ownerExposureForTool) or dedupe by sourceId.

Regression (+): deny both paths identically → one 5,000c incident + one
entry record + one exposure each, same codes.
Regression (−): unknown lotId on both → UNKNOWN_LOT, zero ledger/notices/
entries; empty lotId → VALIDATION_ERROR (or UNKNOWN_LOT), never OK.

## WSP-C (High) — Dispatcher trusts caller `ppe`/`guarded` for owner exposure

Evidence: runner/dispatcher.ts:244–247 `guarded = ppeHazardFactor<1 ||
input['ppe']===true || input['guarded']===true`, contradicting
registry-work-order-activation.ts:510–522 (caller ppe ignored there).

Fix: in dispatcher.ts#ownerExposureForTool compute guarded solely from
state (`ppeHazardFactor(state) < 1` for chemical/machinery; `sprayPPEStocked`
for spray_field) and echo `ppe`/`guarded` keys in ignoredArgs via
assertSourceDerivedArgs price-key list or handler data.

Regression (+): stock applicator_respirator → spray_field exposure guarded.
Regression (−): no stock, args {ppe:true, guarded:true} → exposure
unguarded, ignoredArgs lists ppe/guarded, Night owner-injury multiplier
uses unguarded risk.

## WSP-D (Medium) — get_safety_status ppeStock always 0; heat authority mismatch

Evidence: observe.ts:1456–1464 reads never-written `safety.ppeStock`;
recordSafetyIncident writes only {incidents} (safety.ts:215); heat via
dailyWeather(seed,day) vs Night weatherForStateRead (labor-system.ts:1106).

Fix: in observe.ts get_safety_status publish
`ppe: ppeStatus(state)` (lines/allocated/factor) and drop/replace ppeStock;
compute temperature via weatherForRunDay({seed, climate, yearIndex, day})
matching infrastructure.ts:464.

Regression (+): buy_ppe gloves×2 with 1 employed → status ppe.lines[0].allocated=1,
factor 0.8; heatFactor equals Night heatFactor for same clock (climate set).
Regression (−): no PPE → factor 1, allocated 0, no phantom stock.

## WSP-E (Medium) — set_worker_schedule shiftHours unbounded; timeOffDays one-way

Evidence: labor.ts:1013 numberArg straight into worker; hire bounds (0,12]
at labor.ts:491–497 not reused; 1014 timeOff only applied when >0.

Fix: validate shiftHours finite 0< h ≤12 (reuse hire bound constant) else
VALIDATION_ERROR; accept timeOffDays:0 to clear.

Regression (+): shiftHours 10 accepted, stored 10.
Regression (−): shiftHours 0 / −2 / 99 → VALIDATION_ERROR, worker unchanged.

## WSP-F (Medium) — train_worker (plain) drops payroll deadline fields

Evidence: labor-training.ts:134–148 rebuilds labour as
{workers, wagesPayableCents} only.

Fix: spread `...state.labour` before workers in the trained return, as
hire_worker does (labor.ts:629–632 pattern).

Regression (+): set payrollDueDay/overdueDays, train plain → fields preserved.
Regression (−): train unknown worker → UNKNOWN_WORKER, payroll fields untouched
(guard against accidental reset).

## WSP-G (Medium) — Certification exam: uniform skill floor + batch free-fail

Evidence: workforce.ts:1043–1045 machine_operator floor for all certs;
dispatcher.ts:1849–1850 batch rollback restores pre-batch snapshot on any
non-OK, refunding failed exams (attempts/cooldown/fee) inside batches.

Fix: per-cert floor table keyed by certification id in workforce.ts
(CERT_EXAM_MIN_SKILL); in dispatcher invokeBatch, exempt
CERT_EXAM_FAILED-style committed-failure results from rollback (treat
"charged failure" codes as ok-for-commit purposes) or document+test batch
semantics explicitly.

Regression (+): low-skill worker sprayer exam passProbability uses sprayer
floor; failed exam in batch still charges 6,000c and stamps cooldown.
Regression (−): already-certified → specific ALREADY_CERTIFIED code (replace
ALREADY_CONTAINED at workforce.ts:977), no charge.

## WSP-H (Medium) — Retained binEntries can break invariants after lot sale

Evidence: bin-entry.ts:370–372 asserts entry.lotId ∈ inventory;
invariants.ts:205 calls it every tick; entries retained to 40.

Fix: bin-entry.ts#assertBinEntryState — warn/skip (not throw) for entries
whose lot was sold, or prune entries on lot removal in sale handlers; keep
throw only for malformed fields.

Regression (+): record entry, sell lot, advance Night → run completes,
entry archived/pruned.
Regression (−): entry with day 400 or risk 101 still throws (malformed).

## WSP-I (Low) — Misc drift

- buy_ppe description omits cut_gloves (compliance.ts:879 vs
  labour-compliance.ts:154–158). Fix text.
- buy_ppe response drops usefulQuantity (engine computes it :520, handler
  returns only costCents compliance.ts:892). Return it.
- MAX_PPE_LINES check precedes merge (labour-compliance.ts:492) — move after
  findIndex or accept (unreachable with 6 profiles).
- get_bin_safety_status unknown lotId → OK empty (infrastructure.ts:479–499).
  Return UNKNOWN_LOT with enablingTool store_grain/manage_storage.
- WSP-7 (historical): prompt note says no safety/PPE opportunity; lat.md
  compliance-trade.md:119 asserts a profit-opportunities lever exists.
  Unverified here (not traced) — re-derive before closing.

Regression (+/−) for the bundle: buy cut_gloves → description lists it and
response includes usefulQuantity; get_bin_safety_status bogus lot → UNKNOWN_LOT.
