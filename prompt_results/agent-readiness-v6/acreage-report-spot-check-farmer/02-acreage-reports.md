# Stage 2 — Acreage reports

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger / NAV / invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `file_acreage_report` args read: `crop`/`commodity`/`programId`/`cropId`, `filedAcres`/`acres`, `year`/`yearIndex` (`finance.ts:1641-1658`); no declared schema ⇒ generated closed fallback (`registry.ts:262-275,599-636`) | order 36.11, phase `M/A/E`, domain finance (`finance.ts:1635-1638`); not in `REQUIRED_TOOL_ARGS` (`registry.ts:278-388`) so empty call reaches handler | Handler validates positive finite acres, safe-integer year ≥0 (`finance.ts:1659-1671`); writes `acreageReportKey` + `fsa_acreage_day:` marker (`1710-1727`) | Returns key, deadlineDay 137, election deadline, signup window (`1737-1750`) | Persisted in `programsState.applications` (string seam, `state/types.ts:435`) | source-verified (generated key list itself is single-line JSON, not enumerable via allowed read tools — see verification.md) | Partial |
| Reachable | Direct filing, incl. lease-only farm (description, `finance.ts:1640`) | No field/lease prerequisite in handler | Crop normalized via `marketCrop` (`engine/markets.ts:665-669`: `winter_wheat→wheat`, `corn_early→corn`) | — | — | source-verified | Partial: wheat key mismatch (91-A02) |
| Executed | Re-file same acres ⇒ `ALREADY_FILED`, state unchanged (`finance.ts:1699-1709`); different acres replaces report key but **appends** new `fsa_acreage_day` marker without removing old (`1716-1727`) | Dispatcher idempotency also caches by content hash (`dispatcher.ts:973-1011`) | `acreageReportTimely` uses **minimum** marker day (`programs.ts:953-992`) | — | Duplicate markers accumulate across re-files | source-verified | Partial (91-A12) |
| Effective | Deadline: `clock.day > 137` ⇒ `DEADLINE_PASSED` (`finance.ts:1672-1689`) — but **caller `yearIndex` is not compared to current year** (`1652-1664`) | — | Future-year report filed day ≤137 in year N is timely for year N+1 spot-check (`acreageReportTimely:983-992` checks only day number) | — | Spot-check still gates payment (stage 03) | source-verified | **Fail**: pre-filing future acreage (91-A05) |
| Effective (alt path) | `apply_grant program_id=arc_plc` + `answers.filedAcres` (`tools/registry/programs.ts:771-790,865-889`) | phase `M/A/E` (`programs.ts:289`) | Writes legacy key **without filedDay** (`881-885`) and replaces all `fsa_acreage_day` markers with today (`874-889`), even if an on-time marker existed | — | A day-250 signup filing destroys a day-100 timely marker ⇒ Night `ACREAGE_REPORT_LATE` | source-verified | **Fail** (91-A06) |
| Observable/recoverable | Rejection codes specific, state returned unchanged on `VALIDATION_ERROR`/`DEADLINE_PASSED` (`finance.ts:1666-1689`) | — | `parseAcreageReportKey:909-944` rejects malformed keys (null) | — | No invariant validates report-key uniqueness (grep: no `acreage_report` in invariants) | source-verified | Partial |

## Trace

`file_acreage_report` → `marketCrop` → validation → deadline (137) → dedupe/replace in `applications` → persisted string keys → consumed by `filedAcreageFor` (`programs.ts:995-1012`, last matching key wins) and `acreageReportDayFor` (min day). Caller assertion is the only evidence at filing time by design; truth is enforced later at spot-check — except the year is caller-chosen, so the *season* binding is forged. Binding to planted history does **not** occur at filing (no field read in handler).

Findings: 91-A02, 91-A05, 91-A06, 91-A12.
