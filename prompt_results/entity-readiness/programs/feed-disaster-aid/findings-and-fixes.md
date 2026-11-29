# Findings and fixes — `feed_disaster` (current source, re-run)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; runtime not re-probed.

## FD-01 — `apply_grant` is a second, ungated feed-aid authority [High]

- **Evidence**: `apply_grant` (`tools/registry/programs.ts:291-428`) resolves `DISASTER_PROGRAMS.feed_disaster` and calls `evaluateExtendedProgram` (`:320-342`). It takes `acres = numberArg(input, 'acres', 0)` (`:295`) and `filedDocuments` as a caller string array (`:311-316`); the required-document check in `evaluateExtendedProgram` (`engine/programs.ts:374-402`) only asks whether those strings are present. It never calls `evaluateDisasterAid`, `aidFilingFor`, `FORAGE_DISASTER_EVENTS` or `recordAidFiling`; its only gates are stacking, day-336 deadline, document strings, prerequisites (`acreageReportFiled`/`insuranceEnrolled`) and pool.
- **Impact**: an agent can obtain a feed-disaster receivable with no qualifying event, no loss day, no 30-day notice and no state-backed loss, while the documented authority (`claim_disaster_aid`) refuses the same request. Two advertised paths disagree; this is an economically exploitable compliance gap.
- **Exact fix**: in `apply_grant`, route `feed_disaster`/`grazing_disaster` through `claim_disaster_aid`'s shared `evaluateDisasterAid` path (or return `UNSUPPORTED` with `enablingTool: 'claim_disaster_aid'`), and remove the parallel `DISASTER_PROGRAMS` disaster evaluation for these ids.
- **Positive regression**: `apply_grant` with `programId: 'feed_disaster'` and no active event returns a specific redirect/loss-code with no ledger or `scheduled` change.
- **Negative regression**: `claim_disaster_aid` with an active drought event, filing, prerequisites and sufficient pool still pays once with a 45-day due day.

## FD-02 — Filing self-attests the loss [Medium]

- **Evidence**: `file_disaster_aid_documents` (`tools/registry/logistics.ts:2020-2072`) validates only that `eventId` is non-empty, `lossDay` is 1..365, `acres > 0`, and document ids are in `DISASTER_AID_DOCUMENT_IDS` (`:2038-2061`); it does not check that the event exists/is active, that `lossDay` falls inside the event, or that `acres <= farmAcreageForAid(state)`. `claim_disaster_aid` then prefers the persisted filing for `lossDay`/`acres`/`documents` (`disaster-aid.ts tool:120-130`), so the self-attestation becomes the state authority. With no filing, the tool uses caller `lossDay`/`acres` and fills `verifiedDocuments` with all required ids (`:122-135`), explicitly ignoring caller `filedDocuments` (`:259`).
- **Impact**: the "state-backed loss" is only backed by an earlier caller assertion; a fabricated but well-shaped filing is accepted because `evaluateDisasterAid`'s `INVALID_LOSS` branch only runs when a filing exists and then compares the *claim* to it (`:213-243`).
- **Exact fix**: in `file_disaster_aid_documents`, require an active event matching `eventId` on `lossDay` (reuse `evaluateDisasterAid`'s event-window logic), cap `acres` with `farmAcreageForAid(state)`, and refuse a claim when no filing exists (`enablingTool: 'file_disaster_aid_documents'` as a hard rejection, not a paid fallback).
- **Positive regression**: a filing tied to an active event and real acreage is accepted; a later claim with a forged larger acreage returns `INVALID_LOSS`.
- **Negative regression**: a filing for an unknown/inactive event or a loss day outside the event is refused with `NO_ACTIVE_EVENT` before any state write.

## FD-03 — Status tool misreports eligible events and pool [Medium]

- **Evidence**: `get_disaster_aid_status` (`tools/registry/quotes.ts:842-893`) filters events with `['flood','drought','tornado','wildfire','severe_storm']` (`:856-860`), while the settlement authority uses `FORAGE_DISASTER_EVENTS = ['drought','flood','winter_storm','forage_failure','heat_wave','cold_snap']` (`engine/disaster-aid.ts:12-19,174-175`). It also publishes `poolRemainingCents: pool` from the static catalog (`:855,874`) rather than `state.programsState.funds['feed_disaster']`.
- **Impact**: the agent is told to claim on events that will be rejected (`tornado`, `wildfire`, `severe_storm`) and is not shown `winter_storm`/`forage_failure`/`heat_wave`/`cold_snap` that would be accepted; the pool never decreases after payments, so remaining capacity is materially misrepresented.
- **Exact fix**: import `FORAGE_DISASTER_EVENTS` in `quotes.ts`, filter with it, and read `state.programsState.funds[`${kind}_disaster`] ?? DISASTER_AID_POOLS_CENTS[kind]` for `poolRemainingCents`.
- **Positive regression**: the status rows exactly match the event ids `evaluateDisasterAid` accepts, and the pool equals the post-claim fund balance.
- **Negative regression**: an unrelated event (e.g. `tornado`) produces no row with `enablingTool: 'file_disaster_aid_documents'`.

## Now-fixed / resolved

- Event linkage, 30-day notice, required documents, acre cap, pool cap and 45-day lag are live in `claim_disaster_aid`/`evaluateDisasterAid`.
- Rates and pools are authoritative constants (`DISASTER_AID_RATES_CENTS.feed`, `DISASTER_AID_POOLS_CENTS.feed`) and are not caller-controlled; `apply_grant` uses the same values.
- Per-event dedupe via `disasterAidDedupeKey` (`disaster-aid.ts tool:70-78,191-204`) returns `ALREADY_FILED`.

## Non-findings / verified-correct boundaries

`evaluateExtendedProgram` in `apply_grant` does enforce `acreageReportFiled` and `insuranceEnrolled` for disaster kinds (`engine/programs.ts:423-431`), and `claim_disaster_aid` re-checks them (`disaster-aid.ts tool:121,178-190`). `grantReceiptsNight` settles the scheduled receivable on the due day and removes the item (`transfers-night.ts:212-264`).
