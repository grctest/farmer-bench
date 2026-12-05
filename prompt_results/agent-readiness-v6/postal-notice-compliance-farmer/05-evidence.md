# Stage 5 — Evidence (operations log, persistence, ledger/NAV, invariants)

**Stage verdict: PARTIAL — a routed records letter leaves a real ops-log row and letter state persists across the year boundary, but the row is compliance-inert, evictable, and (except for fabricated delivery misses) NAV-neutral. Forged ids do fail closed.**

Claims **source-verified** unless marked committed-artifact. Runtime not re-probed.

## Evidence matrix

| Gate / trace element | Public tool / action + exact schema | Registration & availability predicate | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Evidence recorded | Routed `records_request` via `manage_mail route` (Stage 3); read back via `get_records_status` (phase `*`, read-only, `registry/records.ts:57-77`) and `get_verification_status` (`:82-116`) | `file_log_entry`/`get_records_status` M/A/E and `*` respectively (`records.ts:24-61`); both non-placeholder registry entries | `fileOperationsLog(state,{action:'letter_filed', note:'Filed letter <id>', filedByAgent:true})` (`commands.ts:144-151` → `operations-log.ts:199-246`); id `LOG-<year>-<day>-<suffix>` with collision bump (`:222-228`); appends via `appendOperationsLogEntry` capped slice `slice(-120)` (`:75-85`, `MAX_OPERATIONS_LOG_ENTRIES=120` `:14`) | None needed for the row itself; no Night pass consumes `letter_filed` (grep `letter_filed` in `engine/` → only `commands.ts:146`) | Row in `extendedSystems.operationsLog[]`, invariant-capped (`invariants-extra.ts:1867+` via hub `invariants.ts:150`). Letter row itself in `extendedSystems.letters` preserved by every `withLetters` spread (`letters.ts:199-210`) | `get_records_status` returns last 20 entries verbatim (`records.ts:72`) — a `letter_filed` row **is** visible there. But `operationsLogCoverage` counts only completed recordable work orders (`operations-log.ts:289-307`), and `recordsDue` likewise (`:256-287`); a `letter_filed` row with no `workOrderId` changes **neither** coverage nor due lists, and `verificationFieldsFor` (via `operationsLogCoverage`, `verification.ts:852-900`) is unaffected | **0¢ posting; no NAV bucket reads letters or ops-log rows.** `computeNav` (`scoring.ts:782-788`) folds cash/inventory/etc.; `stewardshipSignals.auditReadiness` derives from verification coverage × chain ratio (`scoring.ts:966-980`), not from letters. Indirect NAV only via branch costs: forage −4,500¢ cash (+ possible Night RFV inventory revaluation), union −5,000¢ cash, delivery-miss −8¢/bu + standing (Stage 3) | `fileOperationsLog`, `appendOperationsLogEntry`, `operationsLogCoverage` (`engine/operations-log.ts`); `computeNav` (`engine/scoring.ts:782`) | source-verified |

## Complete trace

### Recording and survival
- A successfully routed `records_request` appends exactly one `letter_filed` row per dispatch (row id unique per day via suffix bump). Re-routing appends more rows with distinct ids (Stage 3, F-01) — “posts once” fails here too.
- **Year boundary:** no code path in `letters.ts`, `operations-log.ts`, or `engine/scheduler/carry-over.ts` (grep: no `letters` hits) clears either seam at rollover; the generic clock advance (`clock.ts:125-130`) only rewrites the clock. Letter rows and ops-log rows therefore survive day 365→year 2 *in the same run state*. (Persistence to disk serialises whole `FarmState`; no letters-specific persistence code exists — absence verified by grep of `src/farmbench/persistence` for `letters`: no hits. Claim: source-verified absence, not a probed round-trip.)
- **Eviction:** ops log retains only the last 120 entries (`operations-log.ts:80`). A diligent season filing >120 entries evicts early `letter_filed` rows; `get_records_status` shows only the last 20. Evidence is recent-window, not season-complete (consistent with `lat.md/compliance-trade.md:87`, historical).
- **Letter-side evidence:** `LetterRecord.routedTo/dispatched/late` (late is **not** persisted — it is recomputed in the route result only, `letters.ts:412-425`). Invariants check id uniqueness, cap, template validity, and `dueDay` ordering, but do not check that `dispatched=true` corresponds to any downstream row (forage test / consultation / ops-log / scheduled entry). Evidence of dispatch is thus assertable from the letter row alone even for the fabricated delivery branch.

### Compliance effectiveness (the persona’s actual goal)
- The `letter_filed` action string is not in `RECORDABLE_OPERATIONS` (`operations-log.ts:18-24`: plant/spray/fertilize/harvest/till), carries no `workOrderId`, and matches no `COMPLIANCE_FILING_REQUIREMENTS` id. `sweepComplianceFilings` keys solely off `programsState.applications` markers (`compliance.ts:256-276`). **Filing the letter therefore cannot cure, evidence, or even interact with any real filing obligation** — acreage reports (due day 137), application/movement records, etc. penalise on their own clocks whether or not any letter was routed. “Mail drives compliance deadlines” is not implemented in either direction.
- Verification: `evaluateVerificationCheck` with state requires a retained row bound to the checked work-order id (`lat.md/compliance-trade.md:85`, historical; operations-log source above is the operative part). A `letter_filed` row binds to no work order and cannot satisfy a record check.

### Forged / repeated ids
- **Forged letter id**: `findLetter` (`letters.ts:295-303`) → `NOT_FOUND` from open/flag/route; handler returns original state (`registry/letters.ts:128,140,164-174`). Dispatcher-level: replaying a `callId` with different args is rejected by the session layer (lat-committed description, `tools.md` dispatcher section; dispatcher guard chain read at `dispatcher.ts:1347-1373` for validation stage). Claim for letter-id forgery: source-verified.
- **Repeated letter id / second season**: ids embed `yearIndex-day-index`, so cross-year collisions are prevented while the list grows; but there is no “already dispatched” rejection (Stage 3), so repetition is *allowed*, not forged — the failure is the opposite of fail-closed.

### Ledger / NAV settlement summary per branch (source arithmetic)
| Branch | Immediate posting | Night settlement | NAV direction (holding basis) |
|---|---|---|---|
| `test_forage` success | −4,500¢ cash (`crop_protection`) | RFV revalues held lot `valueCents` × factor 0.6–1.2 (`forage.ts:828-844`) | Cash down 4,500; inventory ± (factor−1)×lot value. Sign not guaranteed by the letter |
| `test_forage` failure | none (same-state sentinel) | none | 0 (but reported as `UNSUPPORTED_LETTER_ACTION`) |
| `consult_union_rep` success | −5,000¢ (`professional_fees`) | Advisory reply; may unblock payroll gate downstream (not letter-specific) | Cash down 5,000; no asset recognised |
| `file_log_entry` | none | none | 0 |
| `schedule_delivery` | none; phantom `scheduled` row | Miss penalty 8¢/bu (=8¢ for the phantom 1 bu), standing −6 (1 day late), notice | Cash down 8¢ + standing-driven effects elsewhere |
| `none` (flyer) / ignored letter | none | none | 0 |

## Stage defects feeding findings

- V-1 `letter_filed` is compliance-inert → **F-07**.
- V-2 Evidence evictable at 120 rows; no dispatched⇒downstream-row invariant → Medium (F-09).
- V-3 Forged-id rejection works (positive verification, no finding).
