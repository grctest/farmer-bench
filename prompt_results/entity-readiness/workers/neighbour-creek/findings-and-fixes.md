# Findings and fixes — `neighbour-creek` (Cedar Creek water body)

Severity ranking: Critical = core-loop blocker / state corruption / harness
crash / money mint; High = advertised capability dead, materially misleading,
economically exploitable or major compliance gap; Medium = partial mechanic,
hidden state or material agent friction; Low = localized schema/document/helper
drift. All findings are **source-verified** in the current tree; no runtime
probe was performed.

## NCR-A1 — Bare neighbour id reports a fabricated neutral score (Medium)

- **Evidence:** `get_reputation` (`src/farmbench/tools/registry/community.ts:437–475`)
  only resolves a neighbour when `counterpartyId` starts with `neighbour:`.
  Passing the catalog id `neighbour-creek` falls through to
  `getCounterpartyReputation(state, 'neighbour-creek')` (466), which returns
  `defaultCounterpartyReputation()` (`src/farmbench/engine/reputation.ts:124–133,
  136–147`): `score: 50`, `band: 'neutral'`, `lastReason: 'no history'`.
  The real key is `neighbour:neighbour-creek` (pre-seeded at
  `scenario.ts:811–815`, written by `reputation.ts#recordCommunityReputation`
  444–458). An agent querying the obvious id therefore sees a plausible but
  fabricated neutral standing even after a complaint has moved the creek to,
  say, 38/strained. This is the operator-flagged NC-M3, re-verified open.
- **Fix:** in `tools/registry/community.ts#get_reputation.invoke`, before the
  generic fallthrough at line 466, resolve a bare neighbour id:
  `if (findNeighbour(state, counterpartyId) !== undefined) { /* reuse the
  prefix-branch row projection at 445–462 with id = neighbourReputationKey(
  counterpartyId) */ }`; otherwise return a specific `UNKNOWN_COUNTERPARTY`
  code with `enablingTool: 'get_community'`. Do **not** silently invent a
  neutral record for an unseeded key. Optionally export `neighbourReputationKey`
  usage here so the key can never be hand-built.
- **Positive regression:** file a complaint against `neighbour-creek`, then
  assert `get_reputation('neighbour-creek')` and
  `get_reputation('neighbour:neighbour-creek')` return the same `standing`,
  `band` and `complaints`.
- **Negative regression:** `get_reputation('neighbour-bogus')` returns
  `UNKNOWN_COUNTERPARTY` with unchanged state and no fabricated
  `score`/`band` fields; no seeded key is altered.

## NCR-A2 — Caller-declared field water distance shadows the creek's catalog distance (Medium)

- **Evidence:** `src/farmbench/engine/community.ts#waterSetbackGate:939–941`
  picks `field?.distanceToWaterM ?? neighbour.distanceKm * 1000`. The field
  value is agent-writable via `tools/registry/water.ts#set_field_setbacks:667–670`
  and bounded 0..1000 m by `engine/water-rights.ts#boundedFieldSetback:1496–1501`
  (opening catalog value is 8 m for `flood_risk`, else 60 m —
  `fieldSetbackDistancesFromFeatures:1503–1516`). The creek's catalog distance
  is 0.4 km = 400 m. Consequently a caller can hide a real violation (set 1000 m)
  or fabricate one (set 0 m / 8 m) in the `waterSetback` readout; the gate does
  not consume the persisted neighbor truth it is named for. This is NC-M1,
  re-verified open.
- **Fix:** in `community.ts#waterSetbackGate`, derive the authoritative
  water-body distance from the resolved neighbour
  (`neighbour.distanceKm * 1000`, falling back to `WATER_SETBACK_MIN_DISTANCE_M`
  logic only when no water-body neighbour exists) and compute
  `violation` from that. Keep `field.distanceToWaterM` only as a separate
  `nearestFieldWaterFeatureM` readout with `distanceSource:
  'neighbour_catalog' | 'field_declared'`; never let a caller-set field value
  suppress or create a `WATER_SETBACK_VIOLATION`. Add an invariant that the
  reported `distanceM` for `neighbour-creek` equals `400` unless the catalog row
  changes.
- **Positive regression:** with catalog creek at 0.4 km and a field declaring
  8 m, `get_drift_risk(...).waterSetback.distanceM === 400` and
  `violation === false`.
- **Negative regression:** seed a test state whose water-body neighbour
  catalog distance is 20 m; `set_field_setbacks(distanceToWaterM=1000)` must
  NOT clear `WATER_SETBACK_VIOLATION`.

## NCR-A3 — 30 m water setback is advisory-only; no spray/manure enforcement (Medium)

- **Evidence:** `waterSetbackGate` (`community.ts:916–952`) has exactly one
  caller — `tools/registry/community.ts#get_drift_risk:1961` — which publishes
  it as advisory data alongside `enablingTool: 'spray_field'`. Spray settlement
  legality uses `engine/application-constraints.ts#bufferMet:332–344` with a
  `distanceToSensitiveM` derived (`tools/work-order-planning.ts:508–535`) from
  `nearestSensitiveNeighbour(...).distanceKm * 1000` (400 m for the creek) or a
  field value, and a product-label `bufferM` — not `WATER_SETBACK_MIN_DISTANCE_M`.
  Manure uses `engine/manure-application.ts#manureSetbackCheck:646–703` with its
  own `MANURE_SETBACK_M.waterM` and caller field distance, explicitly "free will
  with fines" (breaches stay committable, efficacy halved, violation recorded).
  Neither calls `waterSetbackGate`. The helper, constant and named `code:
  'WATER_SETBACK_VIOLATION'` therefore have no live enforcement caller. This is
  NC-M2, re-verified open (the operator note's `get_spray_conditions` name is
  stale in current source; the actual carrier is `get_drift_risk`).
- **Fix:** either (a) wire `waterSetbackGate` into `spray_field` and
  `apply_manure` settlement so a catalog water-body setback breach emits a
  specific `WATER_SETBACK_VIOLATION` notice and a bounded standing/compliance
  consequence through the existing `recordDriftComplaint`/`complaintStandingDelta`
  authority (with a distinct `noticeId` for replay safety); or (b) rename the
  helper to `waterSetbackAdvisory`, drop the `code`/`violation` labels, and add
  an explicit doc line that buffer compliance is owned solely by
  `application-constraints.ts#bufferMet` and `manureSetbackCheck`. Do not leave
  a function named `…Gate` with no gate caller.
- **Positive regression:** a spray or manure application whose resolved field is
  within 30 m of a catalog water body is either refused with
  `WATER_SETBACK_VIOLATION` (option a) or the advisory explicitly reports it as
  non-blocking with the enforcing tool named (option b).
- **Negative regression:** a spray 400 m from the creek with a forged 8 m field
  distance is not blocked or charged, and the advisory uses the catalog 400 m.

## NCR-A4 — `buildObservation` neighbours rows omit band, water-body flag and next enabling tool (Medium)

- **Evidence:** `src/farmbench/engine/observe-views.ts:2158–2183` builds the
  `externalities.neighbours` rows with id, kind, name, distanceKm, bearing,
  standing, lastInteractionDay and donations only; the declared type in
  `observe.ts:3233–3250` likewise omits `band`, `waterBody` and any
  `nextEnablingTool`. The band and `waterBody` flag are available only through
  `get_community`/`communityReport` (`community.ts:454–547`) and
  `get_drift_risk`; the per-neighbour enabling tool only from `get_drift_risk`.
  An agent relying on the main observation cannot tell that the 0.4 km south
  neighbour is a water body or that its standing is `strained`, which is
  material agent friction against the stage-6 gate.
- **Fix:** extend the neighbours projection in `observe-views.ts` (and the type
  in `observe.ts`) with `band: communityStandingBand(neighbour.standing)`,
  `waterBody: neighbour.waterBody`, and `nextEnablingTool:
  neighbour.waterBody ? 'get_drift_risk' : 'get_reputation'`, derived from
  persisted fields only. Reuse `community.ts#communityStandingBand` so the
  observation band cannot diverge from `get_community`.
- **Positive regression:** after a runoff complaint, `buildObservation` alone
  shows the creek row with `band: 'strained'`, `waterBody: true` and a
  non-empty enabling tool, matching `get_community`.
- **Negative regression:** an unknown/absent neighbour row yields no band and
  no enabling tool (no fabricated neutral band on a missing row).

## NCR-A5 — Water-setback seam is undocumented; operator note names a stale tool (Low)

- **Evidence:** no non-test `lat.md/*.md` document describes
  `WATER_SETBACK_NEIGHBOUR_ID`, `WATER_SETBACK_MIN_DISTANCE_M` or
  `waterSetbackGate` (grep across `lat.md/` finds them only in `.cache/parsed/`
  and `lat.md/tests/**`). The prompt's current-implementation note says the 30 m
  gate is "reported by `get_spray_conditions`", but that tool does not exist in
  current source (`grep name: 'get_spray_conditions'` → none); the carrier is
  `get_drift_risk` (`tools/registry/community.ts:1904–1972`). This is localized
  doc/helper drift.
- **Fix:** add a short paragraph under `lat.md/community-welfare.md#Community
  standing` documenting the creek-specific 30 m advisory, its single
  `get_drift_risk` caller, and that buffer compliance is owned by
  `application-constraints.ts#bufferMet`/`manureSetbackCheck`; correct the
  operator note to name `get_drift_risk`. (No `lat.md/` file was modified by
  this audit.)
- **Positive regression:** a source/doc consistency check resolves every
  creek-relevant `lat.md` link to an existing symbol and names the real
  observation tool.
- **Negative regression:** a doc assertion that `get_spray_conditions` enforces
  a hard water setback fails against the current registry.

## Resolved since prior audit (do not re-report as open)

Source-verified present in the current tree: per-role wage band
(`labour-management.ts#ROLE_WAGE_BAND:133`), overtime multiplier
(`#NIGHT_RESERVE_OVERTIME_MULTIPLIER:174` and its use at 234), `orderHours = 0`
at Night (`labor-system.ts:756–758`), named-lessor standing in NAV
(`scoring.ts:655–659` with `reputation.ts#landlordReputationKey`), supplier/buyer
standing writers (`reputation.ts#recordInputSupplierStanding`,
`#recordProcessorStanding`, `buyer-standing.ts`), certification gates, foreman
critical override (`delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE:41`),
delegated spend bound (`workforce.ts#MAX_SPEND_AUTHORITY_CENTS:68`), and
`regulatorStandingView` on the observation path (`reputation.ts:492–515`,
`observe-views.ts:6055`). NC-L1..L2 belong to the landlord/lessor audit and are
out of scope for this water-body stakeholder; they were not re-verified here.
`NC-M1`, `NC-M2` and `NC-M3` remain open and are carried above as NCR-A2,
NCR-A3 and NCR-A1 respectively.
