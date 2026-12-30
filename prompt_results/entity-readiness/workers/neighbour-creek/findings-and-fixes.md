# Findings and fixes — `neighbour-creek`

Re-derived on 2026-12-30 from the current tree for
`prompts/plan-prompt/workers-17-neighbour-creek.md`. Evidence class: `source-verified` only; no
runtime probe was performed. Commit-time artifacts are cited as `committed-artifact` where used.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High**
(advertised capability dead, materially misleading, economically exploitable, major compliance gap),
**Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized
schema/document/helper drift).

---

## NC-H1 — The 30 m water-setback gate is advisory-only (High)

**Evidence.** `waterSetbackGate` (`src/farmbench/engine/community.ts:919-953`) has only one caller:
the read-only `get_drift_risk` handler (`src/farmbench/tools/registry/community.ts:2007`).
`WATER_SETBACK_VIOLATION` appears nowhere else in `src/`. Neither `spray_field`
(`tools/registry/field-work.ts`, `tools/work-order-label-checks.ts`, `engine/crop-operations.ts`) nor
`apply_manure` (`tools/registry/manure.ts:584-590`, `engine/manure-application.ts:731-782`) calls
`waterSetbackGate`, and neither records a violation against `neighbour-creek`. Manure and irrigation
setback breaches escalate only into `recordViolation` (`manure_runoff`, `community_complaint`) —
regulator records, not water-body standing. The label-buffer gate (`bufferMet`,
`application-constraints.ts:350-366`) is compared against the 0.4 km nearest-sensitive distance and
therefore always passes at the real water-body distance.

**Impact.** An agent can complete a spray or manure pass inside the published 30 m water setback
without a refusal, a violation, or a change to `neighbour-creek`'s standing; the prompt's
"spatial and setback interaction" is a read-only advisory.

**Fix (exact).**
1. `src/farmbench/engine/community.ts#waterSetbackGate` — expose a reusable predicate returning
   `distanceM`, `requiredM`, `violation`, `code: 'WATER_SETBACK_VIOLATION'`, `enablingTool`.
2. Call it in `src/farmbench/tools/work-order-label-checks.ts` (where `spray_field` builds
   `distanceToSensitiveM`, near line 409) and in `src/farmbench/tools/registry/field-work.ts`
   (the `spray_field` handler before `booked`), refusing with
   `code: 'WATER_SETBACK_VIOLATION'`, `data.waterSetback`, no state change.
3. Call it in `src/farmbench/engine/manure-application.ts#manureSetbackCheck` (or in
   `src/farmbench/tools/registry/manure.ts` next to `manureSetbackCheck`) so a water-body breach is
   either refused or, at minimum, files `recordNeighbourComplaint(state,'neighbour-creek', ...)`
   using the persisted water distance. Add the same neighbour complaint path to the irrigation
   repeat-breach escalation in `tools/registry/field-work-irrigation-gates.ts:110-124`.

**Regression scenarios.**
- Positive: a fixture state with a water-body neighbour at 20 m and a spray order → `spray_field`
  returns `WATER_SETBACK_VIOLATION` with `requiredM: 30`, `enablingTool`, and the state (ledger,
  inventory, workOrders) unchanged.
- Negative: the default `neighbour-creek` at 400 m → spray proceeds (`OK`) and `waterSetback.violation`
  is `false`.

---

## NC-M1 — Field-level distance shadows the water body's catalog distance (Medium)

**Evidence.** `waterSetbackGate` prefers `field?.distanceToWaterM` over
`neighbour.distanceKm * 1000` (`community.ts:943-944`). The public `set_field_setbacks`
(`tools/registry/water.ts:603-700`) writes `fieldSetbackDistancesFromFeatures`
(`engine/water-rights.ts:1503-1515`), which returns `8` (flood_risk) or `60` metres — not the
catalogue's 400 m. The "unknown distances" warnings in `apply_manure`
(`registry/manure.ts:572-582`) and irrigation gates nudge the agent to call that tool.

**Impact.** Once `set_field_setbacks` runs, `get_drift_risk.waterSetback.distanceM` becomes 60 (or
8) rather than 400: the water body's own catalogue geometry is no longer what the gate uses, and a
`flood_risk` parcel reports a false `WATER_SETBACK_VIOLATION`.

**Fix.** In `waterSetbackGate`, derive `distanceM` from the water-body neighbour's catalog
`distanceKm * 1000` when that neighbour exists and only fall back to `field.distanceToWaterM` when
no water-body neighbour is catalogued (or take `Math.min` of the two). In
`fieldSetbackDistancesFromFeatures`, leave `distanceToWaterM` undefined when the parcel has no
water feature rather than returning a 60 m placeholder.

**Regression scenarios.**
- Positive: after `set_field_setbacks` on a non-flood parcel, `get_drift_risk.waterSetback.distanceM`
  equals 400 (the water body distance), not 60.
- Negative: a `flood_risk` parcel in a world without any water-body neighbour keeps its field
  distance and is treated as a field-level setback.

---

## NC-M2 — No default priced/terms effect from the water body's standing (Medium)

**Evidence.** `pricedSprayStandingMultiplier` (`tools/work-order-planning.ts:559-563`) is the only
direct standing-priced economic channel, and it is stamped only when
`sprayStandingPricingEnabledFor(state.runConfig)` is true (`registry-work-orders.ts:843-847`,
`run-config.ts:342-345`), default false. `trade_with_neighbour` and `donate` are kind-closed to
`water_body` (`TRADE_COUNTERPARTY_KINDS`, `DONATION_COUNTERPARTY_KINDS`, `community.ts:100-104`).
The only default economic read is the NAV conduct bucket (`scoring.ts:656-679`), and the community
average channels (`diversified-enterprises.ts:680`).

**Impact.** In a default run, `neighbour-creek` is standing-consequential only for NAV conduct and
the shared average — not for a price/terms interaction. `reputationPriceMultiplier`/
`reputationTermsMultiplier` (`reputation.ts:121-129`) are never applied to a water-body interaction.

**Fix (choose one, decide explicitly).** Either (a) treat the water-body relationship as
NAV/conduct-only by design and state that in `lat.md/community-welfare.md` (remove the implication
that every neighbour prices a term), or (b) enable the spray-standing multiplier for the nearest
sensitive neighbour by default (drop the opt-in gate in `run-config.ts#sprayStandingPricingEnabledFor`
for water_body neighbours) and surface it in `get_drift_risk`.

**Regression scenarios.**
- Positive: with the chosen design, a claim like "neighbour-creek standing changes terms" is
  either true in a default run (spray ticket priced by `communityStandingMultiplier`) or explicitly
  documented as NAV-only.
- Negative: a run with `sprayStandingPricingEnabled` absent stays byte-identical to today for
  neighbourhoods that do not interact with the water body.

---

## NC-M3 — Bare neighbour id reports a fabricated neutral score (Medium)

**Evidence.** `get_reputation` (`tools/registry/community.ts:428-495`) only takes the neighbour branch
when `counterpartyId.startsWith('neighbour:')`. `getCounterpartyReputation(state, 'neighbour-creek')`
misses `state.reputation.counterparties['neighbour:neighbour-creek']` and falls back to
`defaultCounterpartyReputation()` (`reputation.ts:136-149`) → `score: 50`, `band: 'neutral'`, regardless
of the real `state.neighbours` standing.

**Impact.** A text-only agent that reads `get_reputation('neighbour-creek')` after a complaint sees
an unchanged 50 and can conclude the interaction had no effect.

**Fix.** In `get_reputation`, when `counterpartyId` does not start with `neighbour:` and
`findNeighbour(state, counterpartyId)` exists, resolve `neighbour:<id>` (or return a specific
rejection naming `neighbour:<id>`). Keep the existing default for unknown ids.

**Regression scenarios.**
- Positive: after `recordNeighbourComplaint(state,'neighbour-creek', clock, {kind:'drift'})`,
  `get_reputation({counterpartyId:'neighbour-creek'})` returns the lowered standing (e.g. 47), not 50.
- Negative: `get_reputation({counterpartyId:'neighbour-unknown'})` still returns the neutral default.

---

## NC-M4 — Some neighbour standing writers bypass the reputation mirror (Low)

**Evidence.** `coop-system.ts:310,774`, `diversified-enterprises.ts:754`, `finance.ts:231` and
`tools/registry/finance.ts:2740` call `adjustNeighbourStanding` without
`recordCommunityReputation`; only `recordNeighbourComplaint` and the community tool registry mirror.
`reputationReport()` (`reputation.ts:461-485`) then reports a stale `neighbour:<id>` score for those
writes, even though `get_reputation('neighbour:<id>')` masks it by re-reading `neighbour.standing`.

**Fix.** Route those callers through `postCustomWorkStanding` (`community.ts:756-777`) or add the
`recordCommunityReputation` mirror inside `adjustNeighbourStanding` itself (then drop the separate
mirrors).

**Regression scenarios.**
- Positive: after a co-op standing change on `neighbour-coop`, `reputationReport` and the neighbour
  row report the same score.
- Negative: an unknown neighbour id still changes neither store.

---

## NC-M5 — Observation omits the `waterBody` flag; violation hint names the wrong tool (Low)

**Evidence.** `projectExternalities().neighbours` (`observe-views.ts:3116-3145`) lists `sensitiveCrop`
but not `waterBody` (the `communityReport` row at `community.ts:509-547` has both). `waterSetbackGate`
returns `enablingTool: 'spray_field'` on a violation (`community.ts:952`) — the action that triggers
the breach rather than a read/fix tool. No observation alert surfaces the advisory water setback.

**Fix.** Add `waterBody: neighbour.waterBody` to the observation neighbour projection and its
`Observation.externalities.neighbours` type (`observe.ts:4705-4725`). Change the violation
`enablingTool` to `'get_drift_risk'` (or `'set_field_setbacks'` where a field distance is the issue).

**Regression scenarios.**
- Positive: `get_observation().externalities.neighbours` reports `waterBody: true` for
  `neighbour-creek`.
- Negative: a land neighbour reports `waterBody: false` and unchanged fields.

---

## NC-L1 — Tool-name drift between the prompt note and the registry (Low)

**Evidence.** The prompt's implementation note says the setback is reported by
`get_spray_conditions`; the live tool is `get_drift_risk` (`tools/registry/community.ts:1950`). No
`get_spray_conditions` entry exists in `TOOL_REGISTRY`.

**Fix.** Update the note/doc reference to `get_drift_risk` (or register a navigation alias via
`communityElevatorSlotEntry`-style forwarding if the legacy name must stay discoverable).

**Regression scenarios.**
- Positive: the reference resolves to a registered tool name.
- Negative: no duplicate registration is created (`TOOL_BY_NAME` duplicate guard stays intact).

---

## Re-verification of the recorded caveats

| Caveat in the prompt note | Status in current source | Evidence |
|---|---|---|
| NC-M1 caller-declared field water distance shadows catalog distance | **open**, refined: the shadowing value is produced by `set_field_setbacks` from parcel features (8/60 m), and caller-supplied numbers are echoed in `ignoredOverrides` | `community.ts:943-944`, `registry/water.ts:603-700`, `water-rights.ts:1503-1515` |
| NC-M2 30 m gate advisory-only | **open** | `waterSetbackGate` has one caller (`registry/community.ts:2007`) |
| NC-M3 bare neighbour id reports fabricated neutral | **open** | `registry/community.ts:443-467`, `reputation.ts:136-149` |
| NC-L1..L2 from the matching audit | not available in this workspace; the closest current items are recorded above as NC-M4/NC-M5/NC-L1 | search of `prompt_results/` returned no `NC-L1` text |

## Nothing re-reported as open from the remediation note

- Named lessor standing in NAV: absent from `neighbour-creek` scope; `landlordReputationKey`
  resolves `state.leases.agreements[].landlordId` (`reputation.ts:160-176`), not applied to the creek.
- Supplier/buyer standing, certification gates, wage bands: out of scope for this entity and not
  re-audited.
