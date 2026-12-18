# Stage 1 - Orientation

Question: does `buildObservation` show specialty contract terms, identity gates and sample status
before the sale is made?

**Verdict: PARTIAL (insufficient for orientation).**

## Design intent (lat.md)

- `lat.md/tools.md` (Observations) says `buildObservation` projects work orders, alerts, deadlines,
  notices and postings, and that every projected number states its basis.
- `lat.md/marketing-channels.md` says signed specialty deliveries are included in
  `observe-alerts.ts#namedDeadlines` from persisted contract dates so the agent can see the due day
  and settlement tool alongside ordinary market obligations.
- `lat.md/compliance-trade.md` (Specialty contracts and identity preservation) promises that the
  identity rules are consulted at sale, and `lat.md/tool-catalog.md` says `get_specialty_terms` is
  the contract-document read.

## What the code does (source-verified)

- `src/farmbench/engine/observe-alerts.ts#namedDeadlines` pushes one row per signed, unsettled
  specialty contract: id `specialty:delivery:<contractId>`, kind `specialty_delivery`, due day and
  `enablingTool: 'settle_specialty_contract'` (lines 655-672).
- `src/farmbench/engine/observe-views.ts` filters named deadlines to
  `NAMED_DEADLINE_HORIZON_DAYS` (60) at line 5110, so a contract signed on day 1 with the default
  delivery day 240 produces **no deadline row** until roughly day 180.
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` builds the only IP slice:
  `credentials.identityPreserved` from `state.inventory.filter((lot) =>
  (lot as { programmeId?: string }).programmeId !== undefined || lot.grade === 'malting')`
  (lines 1660-1676). `InventoryLotState` (`src/farmbench/engine/state/storage-state.ts`) declares
  `specialtyIdentity`, not a top-level `programmeId`; only `harvestToInventory`
  (`src/farmbench/engine/harvest.ts`) emits the top-level field, and only when the *field* already
  carried a programme.
- The same slice computes `premiumCentsPerBu` from the raw cast field, so a `malting` lot is
  labelled `malting_barley` but reports **premium 0**.
- The whole `credentials` block is omitted unless one of certifications, identityPreserved, chain
  or apiary is non-empty (`observe-views.ts` line 1706), so a farm that only signed a specialty
  contract gets no credentials block at all.
- Nothing in `observe.ts`/`observe-views.ts` reads `signedSpecialtyContracts` for gate state,
  filed documents or sample dates; `specialtyIdentity` appears only in the separate dashboard
  projection `src/_elysia/app/src/sessions/observation.ts#seedDeskView`, not in
  `buildObservation`.

## Seed-1 probe

`probes/probe-specialty-loop.ts` on seed `1`, morning, no ticks:

```
OBS BEFORE:      {"credentialsKeys":null,"identityPreserved":null,"specialtyDeadlines":[]}
SIGN:            OK
OBS AFTER SIGN:  {"credentialsKeys":null,"identityPreserved":null,"specialtyDeadlines":[]}
```

Signing a real contract changed nothing an agent can see. The lot identity written by
`sample_lot` (`{"programmeId":"ethanol_processor", ...}`) is likewise absent from the observation.

## What is missing for an AI agent

- No read of signed contracts (count, programme, delivery day, filed/missing documents).
- No read of identity-gate state per lot without calling `sample_lot`, which mutates state.
- No sample status (sample id, sampled day, stale).
- No statement of the premium that would be paid, or of the programme unit.
- The one deadline that exists is invisible for the first ~60 days of the delivery window and has
  `amountCents: null`.

## Fixes

1. In `observe-views.ts#buildSalesObservationSlices`, project `signedSpecialtyContractsFor(state)`
   into the sales slice: per contract `{contractId, programmeId, deliveryDay, documentsFiled,
   documentsMissing, settledLotIds, premiumCentsPerBu, unit}`.
2. Replace the top-level `programmeId` cast with `lot.specialtyIdentity?.programmeId`, and use the
   resolved programme id for `premiumCentsPerBu` (fix the malting 0).
3. Emit `credentials` whenever a specialty contract exists, not only when the IP slice is non-empty.
4. Add a read-only `get_specialty_status` tool that runs `specialtyIdentityGates` on a lot without
   writing the sample, and returns each failed gate with its enabling tool.
5. Add the contract delivery row to the deadline wall regardless of the 60-day horizon (or give it
   a longer horizon) so a day-240 obligation is not hidden for half the season.
