# Verification — maintenance-shop farmer

## 1. Method

1. Read every non-test Markdown file directly under `lat.md/` plus root `README.md` and `CHANGELOG.md` (focus: `machinery-labor.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `lat.md`, `provenance-integrity.md`, `invariants.md`, `state-model.md`). Excluded `lat.md/tests/**` and `lat.md/.cache/**` per the prompt. Did **not** read `plans/` or `deferred/`.
2. Adopted the preventive-maintenance persona and traced the seven section-3 stages from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
3. Searched for callers of every named helper; a helper/constant/state field/notice with no live caller was not counted as an implemented loop (MSH-20).
4. Consulted the prior-report notes only as historical leads; re-derived every current finding from source before comparison. No prior report file existed in the target folder at audit time.
5. **No tests, no `bun test`, no check chain, no CI, no live model/provider, no source/config/catalog/doc modifications.** Fixed-seed public-dispatcher probe was **skipped** (no explicit operator authorization); runtime behavior was **not re-probed**.

## 2. Run context recorded for evidence

| Field | Value | Source |
| --- | --- | --- |
| Seed | `1` (CLI default; example only) | `src/farmbench/cli/commands/run.ts:262`, `scripts/check-reference-year.ts:28` |
| Ruleset | `standard` | `scripts/reference-year.ts:59` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) | `src/farmbench/engine/state/opening-scenarios.ts:23` |
| Horizon | 365 days | `lat.md/README` "365 days, 4 phases"; `scoring.md#Season orchestration` |
| Probe | None | Operator forbade tests; no provider authorization |

## 3. Evidence classes used

- **[S] source-verified** — derived from current source/docs in this session. Almost all claims below.
- **[A] committed-artifact** — dated tool-schema JSON and reference baselines; treated as historical evidence only.
- **[R] runtime-probed** — none.
- **[H] historical** — prompt post-remediation notes; used only to locate leads, never to establish current status.

## 4. Gate-by-gate verification matrix

Legend: P = pass, Pt = partial, F = fail, NV = not verifiable (no runtime probe).

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Overall |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Orientation | P | P | P | P | Pt (MSH-21) | P | P | Partially functional (Low gap only) |
| 2 Parts | Pt (MSH-13) | P | P | Pt (MSH-17) | P | P | F (MSH-17) | Partially functional |
| 3 Scheduling | P | P | P | P | P | P | P | Fully functional |
| 4 Repair jobs | F (MSH-13) | Pt | P | Pt (MSH-16/19) | Pt (MSH-21) | P | F (MSH-16) | Partially functional / exploitable on direct path |
| 5 Breakdown avoidance | P | P | P | P | P | P | P | Fully functional |
| 6 Value effects | P | P | P | F (MSH-16) | P | Pt (MSH-18) | F (MSH-16) | Partially functional |
| 7 Profit | P | P | P | Pt (MSH-16/18) | P | P | NV | Technically partial; economics not verifiable |

Derivation references for each cell are in the corresponding stage document (`01-orientation.md` … `07-profit.md`), each of which carries its own evidence matrix.

## 5. Symbol-level caller verification

| Named symbol from prompt | Live caller(s) found | Verdict |
| --- | --- | --- |
| `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState` | `src/farmbench/tools/registry.ts:844-905,962-970,1157-1218,1054-1088` | Live [S] |
| `TOOL_ARG_KEYS_BY_NAME`, `fallbackArgKeysFor`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool` | `input-schema-fallbacks.ts:297,1401`; `tool-validation.ts:252`; `registry-types.ts:354`; `dispatcher.ts:1084+` | Live [S] |
| `shopToolEntries`, `orderParts`, `onHandParts` | `registry/shop.ts:23`; `shop.ts:179,237` (order/onHand live) | Live [S] |
| `maintenanceDue`, `openRepairJob`, `completeRepairJob` | `registry/shop.ts:42,77,93`; `shop.ts:270,308,426` | Live [S] |
| `repairDowntimeDays`, `readyTickAfterDays`, `machineMaintenanceCostCents` | `shop.ts:337,376`; `machinery.ts:1011,1195,253`; `machinery-system.ts:2723`; `registry/machinery.ts:1670` | Live [S] |
| `machineryToolEntries`, `repairToolEntries`, `createMachinerySystem` | `registry/machinery.ts:1609`; `registry/machinery-repair.ts`; `machinery-system.ts:258` | Live [S] |
| `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded` | `machinery-system.ts:497,518,423-483,335` | Live [S] |
| `fullConditionValueCents`, `withRecomputedResale`, `repairQuoteCents`, `dealerRepairQuoteCents`, `machineSaleQuoteCents` | `machinery.ts` + shop/night/scoring callers | Live [S] |
| `machineFuelBurnL`, `coldStartFailureRisk`, `fuelDeliveryCostCents`, `refuelToolEntry` | `machinery-system.ts:404`; `machinery.ts:1589`; `machinery-logistics.ts:1013,804+` | Live [S] |
| `applyMachineOdometer`, `applyMachineLayUp`, `MACHINE_LAY_UP_NOTICE`, `machineryNeglectUpliftWithLedger` | `machinery-system.ts:671,677,2359,430` | Live [S] |
| `shopAlerts`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | `observe-views.ts:5070`; `observe.ts`; `ledger.ts`; `scoring.ts`; `invariants.ts:203` | Live [S] |
| `bookCustomHireReplacement`, `customHireWindowQuoteView` | **No caller** (only exports) | Dead [S] → MSH-20 |
| `applyStructureConditionWrite` from pivot-fire path | **Not called** by `settlePivotFireExposure` | Missing [S] → MSH-18 |

## 6. Verification of specific prior claims

| Prior claim (from prompt notes) | Verification result |
| --- | --- |
| Service Night wiring fixed | Verified [S] — `machinery-system.ts:672-674`. |
| `withRecomputedResale` live callers | Verified [S]. |
| Breakdown helpers live | Verified [S]. |
| Shop registrations re-verified | Verified [S] — single `manage_shop`; duplicate detection at registry construction. |
| Machine fire damage → `applyMachineFireDamage` → `withRecomputedResale` | Verified [S] — `events.ts:1046`, `machinery-system.ts:311`, `machinery.ts:2507-2527`. |
| Routine service = `max(dealer quote, NAV gain)` | Verified [S] — `machinery.ts:253-261`; both preview and Night use it. |
| MSH-16 open | Confirmed and sharpened: applies to `repair_machine` via `machineRepairQuote`; shop jobs and Night service are NAV-safe. [S] |
| MSH-14 open (jobs never pruned) | **Resolved** — `boundedShopJobs` prunes completed rows; open cap excludes completed. [S] |
| MSH-13 open (schema drops args) | Confirmed for `quantity`, `machineId`/`machine_id`, `hours`; the scheduled-service stale-`readyTick` sub-issue is **resolved**. [S] |
| Pivot-fire bypasses `applyStructureConditionWrite` | Confirmed still open [S] → MSH-18. |

## 7. Limitations

1. **No runtime evidence.** No fixed-seed public-dispatcher probe, no tests, no provider calls. Source-derived arithmetic can prove a mint (MSH-16) and a stale-write mispricing (MSH-18), and static schema derivation can prove MSH-13, but none of this proves that a dispatcher path succeeds in a real 365-day session.
2. **No persona profitability claim.** Neither seed 1 nor generic reference profitability establishes the maintenance-shop persona's viability; committed reference artifacts are dated and generic (`lat.md/scoring.md`, [A]).
3. **Committed artifacts are not proof.** `docs/reference/tools/machinery-5.json` corroborates the schema finding but is dated; the current source derivation in `registry.ts` is authoritative.
4. **Scope guardrails honored.** Machine trading, custom-work sales, crop planning and marketing were examined only where a maintenance decision changes them (replacement-cover quote is reported as a dead helper, MSH-20; no trading/marketing audit). Farmer home life and succession are out of scope.
5. **Files touched by this audit:** only the ten Markdown files in `prompt_results/agent-readiness-v6/maintenance-shop-farmer/`. No source, test, catalog, config or `lat.md/` files were modified.

## 8. Final verification statement

The maintenance-shop seam is real and mostly live: parts ordering, scheduled service, shop jobs, wear/breakdown, fuel/cold gates, ledger posting, NAV reads and invariants all have source-verified callers. It is **partially functional** because one Critical NAV-mint path, three High blockers (provider schema gap, lead-time bypass, stale structure write) and two lower-severity gaps remain. Economic viability is **not verifiable** from source alone under the operator's no-test constraint.
