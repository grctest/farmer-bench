# Movement-certificate farmer — agentic readiness audit (v4)

## Scope

One narrow strategy over a 365-day season on the public tool surface: a compliant mover logging every arrival/departure/pasture move, issuing certificates before transfers, and respecting the six-day arrival standstill and any disease standstill. Disease response, breeding, feeding and price strategy are out of scope except where a movement decision changes them.

This is a **fresh current-state re-analysis**. v3 `movement-certificate-farmer/` was read in full (README, seven stages, findings-and-fixes), with `CHANGELOG.md` and `lat.md/agent-readiness.md` (V3 findings remediation) consulted to identify applied fixes. Every cited symbol was re-opened; the duplicate-notice-id fix and the schema/description widening were re-verified with seed-1 probes.

## Method

1. Read prompt 74 and all seven v3 stage docs; preserved stage filenames and re-derived each finding.
2. Verified applied fixes: `uniqueNoticeId` is used for standstill and depopulation notices (`src/farmbench/tools/livestock/registry-livestock-followups.ts:2,338,454`), and exported tool schemas now expose `certificateId`, `toPremisesId`, `pathogen`, `unreported`, `standstillDays`, `indemnityRate` (seed-1 `exportToolSchemas()` probe). Depopulation now uses `DEPOPULATION_INDEMNITY_RATE` (`src/farmbench/engine/livestock-reportable.ts:43,201`).
3. Seed-1 probes through `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no provider) confirmed: two same-day `report_disease` calls followed by `end_phase` no longer crash; a movement with `certificateId: "CERT-X"` records the certificate but `cull_livestock` still settles a herd with no certificate; `depopulate` without an active reportable standstill is rejected (`VALIDATION_ERROR`); `manage_markets action=bid` for livestock now returns a price. Probes are under `/tmp/opencode/v4-probe*.ts`. The 300-append paging test was **not re-run**; it is source-verified via `HERD_MOVEMENT_CAP`/`appendHerdMovement`.

## Fresh bottom line

**Now FIXED.** The critical same-day duplicate-notice crash is closed (`registry-livestock-followups.ts:338,454` use `uniqueNoticeId`; seed-1 double-report + `end_phase` → OK). The schema/discoverability gap is largely closed at the exported-schema level and in the `manage_livestock` description (`src/farmbench/tools/livestock/livestock.ts:17`), though the provider cheat sheet is still terse (`src/farmbench/providers/prompt.ts:143`). The indemnity-rate mint is closed: depopulation uses the published 0.5 rate and now requires an active reportable standstill (probe-confirmed). Movement append/cap/paging, certificate issuance on the *move* action, standstill blocking on `sell`, nightly clock decay and chain-audit evidence remain intact (FIX-1).

**Still open.** A certificate is still a ledger record, not a sale gate — no sale/cull/processing handler reads `certificateId` (probe: cull OK with no certificate). `cull_livestock` and three other exits still bypass the arrival standstill. Standstill clocks and certificates are absent from `buildObservation` (herd status shows only the reportable-disease standstill). Natural outbreak pathogens are disjoint from reportable pathogens, unreported high-path-AI moves still evade with only a notice, and `MOVEMENT_RECORD_CAP` is still dead. Movement has no clean-paperwork payoff (seed-1 baseline −478,835 c).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| MVC-1 | High | still-open | Certificate is a record, not a sale gate; no settlement path reads it |
| MVC-2 | High | still-open | `cull_livestock` and three sale paths bypass the arrival standstill |
| MVC-3 | High | FIXED (residual) | Exported schemas + description now expose movement args; prompt cheat sheet still terse |
| MVC-4 | Critical | FIXED | Duplicate standstill/depop notice ids deduplicated; double-report probe no longer crashes |
| MVC-5 | Medium | FIXED | Indemnity rate engine-owned (0.5) and depopulation requires an active standstill |
| MVC-6 | Medium | still-open | Standstill days, certificates and sale-block flag absent from observation |
| MVC-7 | Medium | still-open | Natural outbreak pathogens disjoint from reportable set |
| MVC-8 | Medium | still-open | Unreported avian move still evades its standstill with a notice |
| MVC-9 | Low | still-open | Dead `MOVEMENT_RECORD_CAP` constant; live cap is `HERD_MOVEMENT_CAP` |
| MVC-10 | Medium | still-open (improved) | No clean-movement payoff; seed-1 baseline −478,835 c |
| FIX-1 | — | FIXED | Append/cap/paging, certificate issuance, standstill on `sell`, night decay, chain audit |

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Logging | [stage-2-logging.md](stage-2-logging.md) |
| 3. Certificates | [stage-3-certificates.md](stage-3-certificates.md) |
| 4. Arrival discipline | [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md) |
| 5. Verification | [stage-5-verification.md](stage-5-verification.md) |
| 6. Sale interplay | [stage-6-sale-interplay.md](stage-6-sale-interplay.md) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Severity legend

- **Critical** — routine intended action crashes the run. **High** — core premise unimplemented, bypassable or undiscoverable. **Medium** — mechanic cosmetic/gameable or unpaid. **Low** — observability gap, dead constant, advisory residual.
- Status relative to v3, re-derived against current source: FIXED / still-open / NEW / REGRESSED.
