# Stage 4 — Consequence: does a complaint/fine follow from the computed share?

**Lens question:** does a contamination event or neighbour complaint follow from the
computed share, with a specific enabling tool?

**Verdict: BROKEN for this lens.** The world has a fully live, priced complaint →
standing → NAV chain — but it is fed by erosion/manure/catalog events, **not** by
`yardRunoffRouting`. A routed yard produces only a bare notice with no neighbour, no
standing hit, no fine and no enabling tool; and in live runs it never produces even
that (see F1).

## Intent from the design docs

- `lat.md/community-welfare.md#Community standing` (lines 9-19): `runoff` is one of six
  complaint kinds; `driftComplaintRisk`/`nearestSensitiveNeighbour` target the exposed
  neighbour; `recordNeighbourComplaint` docks standing; bands/multipliers price it.
- `lat.md/environmental-systems.md#Manure management` (9-25) and `#Waste handling`
  (27-35): runoff/setback breaches record violations and nightly liabilities with
  enabling tools.
- `lat.md/land-water.md#Drainage` (47) promises only a notice on a routed yard — the
  suspected dead/advisory seam.

## The live complaint machinery (what works)

- Vocabulary and pricing: `CommunityComplaintKind` includes `runoff`
  (`src/farmbench/engine/community.ts:50-56,123-130`), mapped to catalog event
  `neighbour_runoff_complaint` (157-170); `complaintStandingDelta` clamps a published
  0.5..1.5 magnitude band and debits roughly 12 × band × magnitude points (173-198).
- Durable filing: `recordNeighbourComplaint` (788-852) applies the debit, increments
  `complaints`, mirrors reputation, and stores a bounded `ComplaintRecord` keyed by a
  deterministic `complaintRecordId` (621-634) so replay cannot double-file.
- Night sweep: `causalComplaintSignals` (1259-1314) derives a `runoff` signal from
  `erosionLossKgHa > 25` **or persisted `manure_runoff` violations** (1275-1286);
  `applyCommunityComplaintEvents` (1638-1737) files it at Night (1698-1732), targeted
  by `complaintTargetForKind` (1209-1232) → `nearestSensitiveNeighbour` (1148-1166),
  which would select `neighbour-creek` (0.4 km, water body). This is driven by
  `communityComplaintsNight` (`src/farmbench/engine/finance/lifecycle-night.ts:15-27`)
  from `finance-system.ts:159`.
- Manure path is live: `apply_manure` records `manure_runoff` on heavy rain, unknown
  setbacks, setback breach, late incorporation and unsafe freeboard, and escalates
  after three breaches to `community_complaint`
  (`src/farmbench/tools/registry/manure.ts:525-644`).
- Priced consequence: standing reaches NAV through
  `scoring.ts#environmentalQualityBreakdown.standingCents` (629-651) at
  `STANDING_CENTS_PER_POINT = 400` (414), and `communityStandingMultiplier` /
  `communityTermsMultiplier` (community.ts:143-155) move local trade prices.
  `communityAlerts` (1739+) surfaces complaints with an `enablingTool`.

## The broken yard consequence

`src/farmbench/engine/automation.ts#advanceDrainageNight` (425-443):

```
if (routedFieldIds.length > 0) {
  next = { ...next, notices: [...next.notices, ...routedFieldIds.map((fieldId) => ({
    id: 'NOTICE-YARD-RUNOFF-...', code: 'YARD_RUNOFF_TO_DITCH',
    message: `Yard runoff routed to ditch on ${fieldId}; contain the yard`,
  }))] };
}
```

- It calls **no** `recordNeighbourComplaint`, posts **no** ledger entry, sets **no**
  neighbour standing delta, and attaches **no** `neighbourId` or `enablingTool` to the
  notice (contrast `appendAutomationNotice` at 167-193, which supports `enablingTool`).
- It is not a complaint notice code (`isComplaintNoticeCode`,
  `complaintKindForNoticeCode` at community.ts:701-722 ignore it), so it never enters
  `complaintChain`, `communityAlerts`, or the response tool.
- `causalComplaintSignals` does not inspect `YardRunoffRouting` or `contaminationRisk`,
  so even a routed yard at risk 1.0 files nothing on its own.
- And because of F1 the block is unreachable in any real run: the notice is a dead
  branch in current code.

## What works / what is broken

- **Works:** a generic, replay-safe, priced runoff-complaint chain exists and fires
  from manure/erosion state. A contained/uncontained standoff would have a real NAV
  signal *if* the yard route produced a complaint.
- **Broken:** no contamination event follows the computed share; the only yard-specific
  output is an unactionable notice; there is no enabling tool to fix the yard.

## Fix (file/symbol level)

1. In `automation.ts#advanceDrainageNight`, for each routed field call
   `recordNeighbourComplaint(next, targetId, clock, { kind: 'runoff', magnitude:
   effects.yardRunoff.contaminationRisk, source: 'causal', recordKey:
   `YARD-RUNOFF-${fieldId}-${clock.yearIndex}-${clock.day}` })`. Target via
   `WATER_SETBACK_NEIGHBOUR_ID` / `nearestSensitiveNeighbour`
   (`community.ts:913,1148-1166`), falling back to the water-body neighbour.
2. Post a bounded containment/cleanup charge through the existing ledger helper (e.g.
   `payOrAccrue(..., 'fines', cents)`) behind the same once-key, so a wet year has a
   real cash/NAV cost; price from `contaminationRisk` with a published cap.
3. Attach `enablingTool: 'manage_water_ops action:set_yard_containment'` and
   `neighbourId` to the `YARD_RUNOFF_TO_DITCH` notice (use `appendAutomationNotice`);
   add a `contamination`/`YARD_RUNOFF_TO_DITCH` mapping in
   `community.ts#complaintKindForNoticeCode` so it reaches `complaintChain` and
   `communityAlerts`.
4. Feed `contaminationRisk` into `causalComplaintSignals` as an additional runoff
   signal so the nightly sweep is the single filing authority rather than duplicating
   filing in automation.
5. Add an enabling tool in `water-operations.ts` that builds/repairs containment and
   clears the posted liability, so the agent can actually respond.

**Findings:** F2 [High], F7 [Low].
