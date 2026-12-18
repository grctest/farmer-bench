# Stage 4 — Compliance and deadlines

**Verdict: Partial.** `COMPOST_TURNS_REQUIRED = 3` and `COMPOST_CURE_DAYS = 60` genuinely gate finished compost, but a missed turn/cure deadline emits only an undated alert and a silent loss of readiness — no specific, dated, non-destructive penalty with an actionable next tool. The MMP deadline, by contrast, is fully live. All evidence `source-verified`; no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| 3 turns AND 60 days required to cure | `manure-storage.ts#advanceManureStorageNight` `:646-654`, `COMPOST_TURNS_REQUIRED` `:102`, `COMPOST_CURE_DAYS` `:103` | source-verified |
| 7-day turn cooldown; missed → `PREREQUISITE` only | `manure-storage.ts#turnCompost` `:950-954` | source-verified |
| Turn-due alert is undated, low severity | `manure-storage.ts#manureAlerts` `:1255-1266` | source-verified (CW-03) |
| No compost turn/cure penalty anywhere | source-wide search of `COMPOST_TURNS_REQUIRED`/`COMPOST_CURE_DAYS`/`turn_due` callers | source-verified (CW-03) |
| MMP deadline posts dated notice + once-only fine | `compliance.ts#sweepMmpDeadlines` `:628-709`; `MMP_LATE_PENALTY_*` | source-verified |
| MMP/waste notice enabling tools map to registered tools | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` `:4512-4519` | source-verified |

## Complete trace

- **Public tool/action + exact schema:** `manage_manure action:turn(windrowId)`; `action:apply(windrowId,fieldId)`; `action:status` for readiness. Compliance reads: `get_mmp_status` (`tools/registry/compliance.ts:777-795`), `get_waste_status` (`tools/registry/operations.ts:70-159`). Schema as stage 1.
- **Registration and availability predicate:** as stage 1. There is no separate "compost compliance" tool; deadlines are engine-owned.
- **Handler:** `turnCompost` re-checks the 7-day cooldown; `applyFinishedCompost` re-checks `windrow.cured` (returning `NOT_READY` otherwise) — both are boundary checks, not penalty posts.
- **Engine mutation:** cure transition in `advanceManureStorageNight` flips `cured: true`, stamps `curedOnYearIndex/curedOnDay`, and charges cure labour once when `turnCount ≥ 3 && age ≥ 60` (`:650-677`). No other state changes for lateness. By contrast `sweepMmpDeadlines` posts a `fines`/`cash` entry, a dated `NOTICE-MMP-LATE-<year>` with `code: 'MMP_ANNUAL_UPDATE_LATE'`, a reputation hit and an `mmp_penalized:<year>` once-key (`:645-708`).
- **Scheduler/Night caller:** `advanceManureStorageNight` from `finance-system.ts:186`; `sweepMmpDeadlines` is called from the compliance sweep (Night), documented in `lat.md/compliance-trade.md:13`.
- **Persisted state and invariants:** `windrow.cured`, `curedOnYearIndex/Day`, `turnCount`, `lastTurn*`; `programsState.applications` MMP penalty stamps; notices with stable ids. Invariants check windrow count/feedstock, not deadlines (`manure-invariants.ts:357-373`).
- **Observation/alert:** `manure:turn_due:<id>` alert carries `enablingTool: 'manage_manure'` but no `day`/deadline date (`manure-storage.ts:1255-1266`); `observation.manureReadiness.mmp` publishes `annualUpdateDue/Overdue/overduePenaltyCents` from `mmpCadenceView` with `enablingTool: get_mmp_status` (`observe.ts:3857-3872`). `noticeEnablingTool` maps `MMP_ANNUAL_UPDATE_LATE` → `file_report` and `MANURE_OVERFLOW` → `manage_manure` (`observe-alerts.ts:4512-4519`).
- **Ledger/NAV settlement:** MMP late penalty posts `fines`/`cash` once per due year; compost turn/cure lateness posts nothing. `complianceLiabilityNavValueCents` carries MMP filing-fee exposure while retention is active (`scoring-nav-helpers.ts:64-74`); no compost deadline liability exists.
- **Exact source symbol:** `manure-storage.ts#turnCompost`, `#manureAlerts`, `#advanceManureStorageNight`; `compliance.ts#sweepMmpDeadlines`.
- **Findings:** CW-03 (Medium). (CW-01 also affects this stage because labour is charged only at successful cure.)
