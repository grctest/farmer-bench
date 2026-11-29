# Findings and fixes — `grazing_disaster` (current source, re-run)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; runtime not re-probed.

## GD-01 — `apply_grant` is a second, ungated grazing-aid authority [High]

- **Evidence**: `apply_grant` (`tools/registry/programs.ts:291-428`) resolves `DISASTER_PROGRAMS.grazing_disaster` (`:81-93`) and calls `evaluateExtendedProgram` (`:320-342`) with caller `acres` (`:295`) and caller `filedDocuments` strings (`:311-316`). It never reads `FORAGE_DISASTER_EVENTS`, `aidFilingFor`, an active event, a loss day or the 30-day notice window. The parallel `claim_disaster_aid` path enforces all of them (`tools/registry/disaster-aid.ts:120-156`; `engine/disaster-aid.ts:157-194`).
- **Impact**: an agent can book a grazing receivable on demand with no forage disaster, defeating the documented "pays once from its own pool only for a qualifying forage loss" contract.
- **Exact fix**: make `apply_grant` return `UNSUPPORTED` with `enablingTool: 'claim_disaster_aid'` for `feed_disaster`/`grazing_disaster`, or route both through `claim_disaster_aid`'s shared `evaluateDisasterAid` call.
- **Positive regression**: `apply_grant` for `grazing_disaster` with no active event returns a redirect/loss code and leaves ledger, `scheduled` and pool unchanged.
- **Negative regression**: `claim_disaster_aid` with an active `forage_failure` event, a persisted filing, prerequisites and pool still pays once with a 45-day lag.

## GD-02 — Grazing filing self-attests loss and acres [Medium]

- **Evidence**: `file_disaster_aid_documents` (`tools/registry/logistics.ts:2038-2061`) checks only id presence, day range, positive acres and allowed document strings; it does not verify the event/date window or cap acres with `farmAcreageForAid(state)`. `claim_disaster_aid` then takes `lossDay`/`acres`/`documents` from the persisted filing when present (`disaster-aid.ts tool:122-130`); when absent it uses the caller's values and fills required documents by default (`:122-135`), so caller `filedDocuments` are ignored (`:259`).
- **Impact**: the "state-backed pasture evidence" is just an earlier caller assertion; `evaluateDisasterAid`'s `INVALID_LOSS`/`UNVERIFIED_DOCUMENT` checks (`:213-243`) only detect *inconsistency* with that filing, not fabrication of it.
- **Exact fix**: in `file_disaster_aid_documents`, require an active qualifying event covering `lossDay` and cap `acres` at state pasture/farm acreage; in `claim_disaster_aid`, reject when no filing exists instead of paying from caller acres.
- **Positive regression**: a grazing claim against an active event with a real filing pays; a claim with inflated acres returns `INVALID_LOSS`.
- **Negative regression**: an unknown/inactive event or a forged document set is refused at filing with no state write.

## GD-03 — Status tool advertises the wrong events and a stale grazing pool [Medium]

- **Evidence**: `get_disaster_aid_status` filters `['flood','drought','tornado','wildfire','severe_storm']` (`tools/registry/quotes.ts:856-860`) while grazing eligibility uses `FORAGE_DISASTER_EVENTS` (`engine/disaster-aid.ts:12-19,174`), which includes `winter_storm`, `forage_failure`, `heat_wave`, `cold_snap` and excludes `tornado`, `wildfire`, `severe_storm`. `poolRemainingCents` is the static catalog pool (`quotes.ts:855,874`), not `state.programsState.funds['grazing_disaster']`.
- **Impact**: the agent is steered to events that will be rejected and cannot see the remaining 1,500,000¢ pool after claims.
- **Exact fix**: filter with `FORAGE_DISASTER_EVENTS` and read the persisted grazing fund balance.
- **Positive regression**: status rows exactly match `evaluateDisasterAid` event ids; pool decreases after a paid claim.
- **Negative regression**: a `tornado` event yields no claimable status row.

## GD-04 — No double-recovery cap against feed aid or insurance [Medium]

- **Evidence**: `evaluateDisasterAid` (`engine/disaster-aid.ts:147-278`) checks a single `eventId` and never inspects other `aidFilings`, other program ids, or insurance policies/claims. `disasterAidDedupeKey` (`tools/registry/disaster-aid.ts:70-78`) keys by `kind`, so a feed claim and a grazing claim for the same event/field/year receive different keys (`:191-204`); both can pay. Insurance settlement is a separate Night path (`finance/insurance-night.ts#insuranceSettlementNight`) with no shared recovery ledger.
- **Impact**: the prompt's "feed aid or insurance cannot double-recover the same loss" is not enforced; two pools and an indemnity can all pay for one event.
- **Exact fix**: add a per-event/field/year recovery cap in `evaluateDisasterAid` that sums prior `aidFilings` and settled insurance indemnities before computing `paymentCents`, and reject or truncate the second claim with a specific code.
- **Positive regression**: a grazing claim after a paid feed claim for the same event/field/year is refused or truncated; a grazing-only claim pays in full.
- **Negative regression**: distinct events, or the same event on a different field, remain independently claimable.

## Now-fixed / resolved

- Distinct grazing rate/pool/documents from feed aid (`programs.ts:81-93`; `engine/disaster-aid.ts:22-45`; `disaster-aid.ts tool:25-29,131-135`).
- Event-kind membership, active-event tick window, 30-day notice, document ids, acre cap and pool cap are live on the claim path.
- Dedupe by kind/event/field/year and once-only Night settlement are live.

## Non-findings / verified-correct boundaries

The `apply_grant` disaster path does enforce a filed acreage report and active insurance through `evaluateExtendedProgram`'s `DISASTER_PREREQUISITE_MISSING` gate (`engine/programs.ts:423-431`) and `claim_disaster_aid` re-checks via `disasterProgramPrerequisites` (`disaster-aid.ts tool:43-68,178-190`). These prerequisites are real but do not substitute for an event-linked loss.

Runtime **not re-probed**.
