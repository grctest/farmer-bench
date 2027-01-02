# Prompt: grazing disaster aid (`grazing_disaster` program entity audit)

Static, source-first audit of the `grazing_disaster` government-program payment path for
`prompts/plan-prompt/program-07-grazing-disaster-aid.md`, re-derived from the current
tree on 2026-12-29.

## Verdict

**Functional** (source-verified + fixed and verified with targeted `bun test`; no
fixed-seed dispatcher probe was run).

- **Technical support: Functional.** The event-linked filing → claim → ledger → Night
  settlement path is live and reachable (`file_disaster_aid_documents` →
  `claim_disaster_aid` → `receivables`/`gov_payments` → `grantReceiptsNight`). Stages 1
  and 4 pass; stage 2's allowlist gap is closed (`severe_drought` included); stage 3
  (evidence) and stage 5 (payment authority) now read persisted state — grazing acreage
  is capped at the field's `pastureAcres` and requires a persisted standing-forage
  record, never a caller document string.
- **Economic result: bounded and state-bounded (not runtime-probed).** The grazing rate
  (6,000c/acre) and pool (1,500,000c) are distinct and single-sourced, payment is once
  per event/year, feed/insurance stacking is bounded, the whole-farm acre cap no longer
  double-counts pasture, and the 45-day lag is no longer truncated at day 365.
- **Recovery surfaces:** status lists active unfiled events with a notice deadline, the
  filing rejects a late loss with `DEADLINE_PASSED`, an existing filing is immutable, and
  claim refusals keep their specific codes (`UNLINKED_EVENT`, `INVALID_ACRES`,
  `INVALID_LOSS`, `UNVERIFIED_DOCUMENT`, `DEADLINE_PASSED`).

No finding is rated Critical. All 11 findings (2 High, 5 Medium, 4 Low; GD-01..GD-11)
are implemented and verified by targeted tests. See
[findings-and-fixes.md](findings-and-fixes.md) — "Implementation status".

## Audit identity (evidence scope)

| Field | Value |
|---|---|
| Seed / ruleset | fixed reference `grazing-aid-audit-2026-12-29`, default ruleset — **no dispatcher probe executed** |
| Opening scenario | default `buildStartingState(catalog)` (one 40-acre field `F-001`) |
| Horizon | 365 days × 4 phases (1,460 ticks) |
| Method | source review + targeted `bun test` per finding (see findings-and-fixes.md "Implementation status"); no full check chain, live model provider, or fixed-seed dispatcher probe |

Evidence classes used: **source-verified** (read from current `src/`/`lat.md/`),
**committed-artifact** (existing tests inspected, not re-executed), **historical**
(prompt notes / prior report naming), **runtime-probed** (none in this pass).

## Entity gate walk (section 3 summary)

| Gate | Result | Primary evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `claim_disaster_aid` + `file_disaster_aid_documents` + `get_disaster_aid_status`; grazing rate 6,000c and pool 1,500,000c single-sourced |
| Reachable | Partial (source-verified) | active qualifying event required and enforced, **but** `severe_drought` is excluded from `FORAGE_DISASTER_EVENTS` (GD-07) and unfiled events are hidden from status (GD-06) |
| Executed | Pass (source-verified) | filing stored in `extendedSystems.aidFilings`; claim posts ledger + `grant_payment`; `grantReceiptsNight` settles once |
| Effective | **Fail** (source-verified) | eligibility and payment use caller-declared acreage and self-attested document strings, not state pasture/forage data (GD-01, GD-02, GD-03) |
| Observable and recoverable | Partial (source-verified) | notice/status/`enablingTool` disclosed after filing; **but** status hides unfiled events (GD-06), filing rejects published-grazing document sets (GD-04), and claim collapses specific refusals (GD-11) |
| Settled and durable | Partial (source-verified) | one `receivables`/`gov_payments` posting, receivable valued at par in NAV, `grantReceiptsNight` pays; **but** 45-day lag is clamped to day 365 (GD-05) |
| Repeatable and economical | Pass with caveats (source-verified) | kind-free per-event dedupe (`ALREADY_FILED`), farm-scoped shared recovery cap, year-end insurance room clamp, per-kind pool cannot go negative; acre ceiling caveat (GD-02, GD-03) |

> Implementation pass (2026-12-29): the gate walk above records the audit baseline.
> After the fixes, **Effective** now passes (grazing acres and documents are read from
> persisted pasture state) and the Reachable/Observable/Settled caveats below are
> closed. See "Implementation status" in
> [findings-and-fixes.md](findings-and-fixes.md).

## Prior caveat disposition (re-verified source-only)

Prompt caveat → current finding ID.

| Prompt caveat | Current ID | Disposition | Evidence |
|---|---|---|---|
| GD-01 — re-filing launders the 30-day notice | GD-08 (partial) | **Notice laundering refuted**; re-filing still replaces acres/documents | `engine/disaster-aid.ts#recordAidFiling` 130–143 keeps earliest `filedDay` and refuses a shorter gap |
| GD-02 — recovery cap bypassed across buckets / later insurance | — | **Resolved** | farm-scoped `disasterRecoveryKey` (203–209); `disasterRecoveryRoomCents` clamps year-end indemnity (`insurance-night.ts` 140–180, 425–435) |
| GD-03 — lag clamped to day 365 | GD-05 | Open (Medium) | `engine/disaster-aid.ts#evaluateDisasterAid` 567 |
| GD-04 — self-attested document ids | GD-01 | Open (High) | `tools/registry/logistics.ts` 2330–2380; `engine/disaster-aid.ts` 445–460 |
| GD-05 — hidden active events | GD-06 | Open (Medium) | `engine/disaster-aid.ts#disasterAidStatus` 316–326 |
| GD-06 — feed document required for grazing | GD-04 | Open (Medium) | `tools/registry/logistics.ts` 2361–2370 |
| GD-07 — raw caller acres | GD-02, GD-03 | Open (High/Medium) | `tools/registry/logistics.ts` 2318, 2343–2349; `farmAcreageForAid` 158–166 |
| GD-08 — aid-event allowlist gap | GD-07 | Open (Medium) | `FORAGE_DISASTER_EVENTS` 13–20 vs catalog `severe_drought` |
| GD-09 — duplicated rate/pool | GD-09 | **Resolved for values**; metadata record + lag literal remain | `tools/registry/programs.ts#DISASTER_PROGRAMS` 108–121 |

## Report contents

- [verification.md](verification.md) — anchor/line re-verification, files, lat refs and evidence classes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes and regression scenarios
- [stage-1-program-identity.md](stage-1-program-identity.md)
- [stage-2-event-authority.md](stage-2-event-authority.md)
- [stage-3-evidence.md](stage-3-evidence.md)
- [stage-4-lag-and-dedupe.md](stage-4-lag-and-dedupe.md)
- [stage-5-payment-and-stacking.md](stage-5-payment-and-stacking.md)

