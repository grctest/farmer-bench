# Prompt: feed disaster aid (`feed_disaster` program entity audit)

Static, source-first audit of the `feed_disaster` government-program payment path for
`prompts/plan-prompt/program-06-feed-disaster-aid.md`, re-derived from the current tree on
2026-12-29.

## Verdict

**Partially functional** (source-verified; runtime not re-probed).

- **Technical support: Partially functional.** The event-linked path is live end to end
  (`file_disaster_aid_documents` → `claim_disaster_aid` → `receivables`/`gov_payments`
  ledger → `grantReceiptsNight`). Five stages were walked; stages 1, 2 and 4 pass their
  gates, while stages 3 and 5 carry open defects (document-set mismatch; self-declared
  filing acreage with a double-counted farm ceiling; unchanged 45-day-lag truncation).
- **Economic result: Partially functional by source arithmetic; not runtime-probed.**
  Rate, pool, per-event recovery cap and per-event dedupe are single-sourced and enforced,
  but the lag truncation (FD-02) and the overstated acre ceiling (FD-03) distort the
  realised amount, and no fixed-seed dispatcher probe was authorised or executed.

No finding is rated Critical or High in current source. Prompt caveats FD-01 (notice
laundering) and FD-03 (cross-field cap/dedupe bypass) are resolved. The remaining prompt
caveats are still open, remapped to the finding IDs below: lag clamp → FD-02, hidden
active events → FD-05, grazing document → FD-04, raw caller acres → FD-03, duplicated
rate/pool → FD-07 (rate/pool resolved, lag literal retained).

## Audit identity (evidence scope)

| Field | Value |
|---|---|
| Seed / ruleset | fixed reference `feed-aid-audit-2026-12-29`, default ruleset — **no dispatcher probe executed** |
| Opening scenario | default `buildStartingState(catalog)` (single 40-acre field `F-001`) |
| Horizon | 365 days × 4 phases (1,460 ticks) |
| Method | source-only; no `bun test`, full check chain, or live model provider; no probe without explicit operator authorisation |

Evidence classes used: **source-verified** (read from current `src/`/`lat.md/`),
**committed-artifact** (existing tests/committed files, not re-executed), **historical**
(prior report/issue registry), **runtime-probed** (none in this pass).

## Entity gate walk (section 3 summary)

| Gate | Result | Primary evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `claim_disaster_aid` + `file_disaster_aid_documents` + `get_disaster_aid_status` registered; `DISASTER_AID_RATES_CENTS`/`DISASTER_AID_POOLS_CENTS` single-sourced |
| Reachable | Pass (source-verified) | `FORAGE_DISASTER_EVENTS` match catalog events; `disasterEventActiveOnDay`; acreage report + active-insurance prerequisites (`disasterProgramPrerequisites`) |
| Executed | Pass (source-verified) | filing stored in `extendedSystems.aidFilings`; claim posts ledger + `grant_payment` `scheduled`; `grantReceiptsNight` settles |
| Effective | Partial | event/day/rate/acres derive from state, **but** filing acreage is caller-declared up to a double-counted farm total (FD-03) |
| Observable and recoverable | Partial | notice/status/`enablingTool` disclosed after filing; **but** status hides unfiled active events (FD-05) and filing/claim document sets disagree (FD-04) |
| Settled and durable | Partial | one `gov_payments`/`receivables` posting, receivable in NAV, `grantReceiptsNight` pays; **but** 45-day lag is clamped to day 365 (FD-02) |
| Repeatable and economical | Pass with caveats | per-event dedupe (`ALREADY_FILED`), per-event shared recovery cap, per-kind pool cannot go negative; acre ceiling caveat from FD-03 |

## Report contents

- [verification.md](verification.md) — anchor/line re-verification and evidence classes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes and regression scenarios
- [stage-1-program-identity.md](stage-1-program-identity.md)
- [stage-2-loss-authority.md](stage-2-loss-authority.md)
- [stage-3-documents-and-notice.md](stage-3-documents-and-notice.md)
- [stage-4-lag-and-dedupe.md](stage-4-lag-and-dedupe.md)
- [stage-5-payment-and-cap.md](stage-5-payment-and-cap.md)

## Prior caveat disposition (re-verified source-only)

Mapping: `prompt caveat` → current finding ID.

| Prompt caveat | Current ID | Disposition | Evidence |
|---|---|---|---|
| FD-01 — re-filing launders the 30-day notice | — | **Resolved** | `engine/disaster-aid.ts#recordAidFiling` 132–143 keeps earliest `filedDay` and refuses a shorter gap (committed-artifact `tests/unit/engine/insurance-claims.test.ts:367`) |
| FD-02 — lag clamped to day 365 | FD-02 | **Open (Medium)** | `engine/disaster-aid.ts#evaluateDisasterAid` 567 |
| FD-03 — cross-bucket cap/dedupe bypass | — | **Resolved** (key is field-free) | `engine/disaster-aid.ts#disasterRecoveryKey` 203–209; `tools/registry/disaster-aid.ts#disasterAidDedupeKey` 76–79 |
| FD-04 — hidden active events | FD-05 | **Open (Medium, mitigated)** | `engine/disaster-aid.ts#disasterAidStatus` 320–326; mitigated by `disaster-recovery-view.ts#disasterRecoveryView` 198 |
| FD-05 — grazing document on feed filing | FD-04 | **Open (Medium)** | `tools/registry/logistics.ts#file_disaster_aid_documents` 2361–2370 |
| FD-06 — raw caller acres | FD-03 | **Open (Medium)** | `tools/registry/logistics.ts` 2318, 2343–2349; `engine/disaster-aid.ts#farmAcreageForAid` 158–166 |
| FD-07 — duplicated rate/pool | FD-07 | **Resolved (rate/pool)**; residual lag literal | `tools/registry/programs.ts#DISASTER_PROGRAMS` 95–106 references `DISASTER_AID_*`; `paymentLagDays: 45` literal remains |
| Prior registry FD-06 — status kind coercion | FD-06 | **Open (Low)** | `tools/registry/quotes.ts` 963 |
| (new) claim requires echoed acres | FD-08 | **Open (Low)** | `tools/registry/disaster-aid.ts` 116, 142–146, 479–491 |
| (new) caller rate ignored not rejected | FD-09 | **Open (Low)** | `tools/input-schema-fallbacks.ts` 1475; handler has no rate read |

