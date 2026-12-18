# Findings and fixes — `neighbour-orchard` (Orchard Ridge)

All findings below were independently re-derived from the **current** source on seed `farmbench-audit-neighbour-orchard-2026-12-18`, ruleset `standard`, default home-place opening, 365-day horizon. Every claim is **source-verified** (current file/symbol). No runtime probe was performed, so no finding asserts that a dispatcher path succeeded or failed at runtime. Prior files in this folder were read only as historical leads and were not used to establish current status.

Severity scale (from the prompt): **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Severity summary

| ID | Severity | Title | Stage(s) | Status |
|---|---|---|---|---|
| `NO-M1` | **Critical** | Lend/return equipment loop mints unbounded cash and standing | 3, 4, 7 | Open (re-verified) |
| `NO-M2` | **High** | Borrowing equipment charges cash but delivers no machine | 3, 4, 7 | Open (re-verified) |
| `NO-M3` | **Medium** | `get_reputation` with the bare neighbour id reports a fabricated neutral score | 1, 5 | Open (re-verified) |
| `NO-M4` | **Medium** | Pre-spray drift check (advisory and hard hold) ignores which field is sprayed | 4, 5 | Open (re-verified) |
| `NO-L1` | **Low** | Drift complaint chain reports the nominal delta, not the applied one | 5 | Open (re-verified) |
| `NO-L2` | **Low** | Drift chain labels the sale-price multiplier as a terms multiplier | 5 | Open (re-verified) |
| `NOR-A1` | **Low** | `sensitive_crop` changes drift exposure but not price/terms (documentation drift) | 4 | Low clarification |

---

## `NO-M1` — Critical: lend/return equipment loop mints unbounded cash and standing

- **Evidence (source-verified):** `src/farmbench/tools/registry/community.ts#share_equipment` (~1172–1287) pays `feeCents` on every `direction === 'lend'` call through `#applyCashLedger` (~188–212) with `accountId: 'custom_work', direction: 'credit'`, which debits `cash` — income is created with no inventory, receivable or expense consumed. It stamps `onLoanTo: neighbourId` and persists a `CommunityEquipmentLoan` whose id is `LOAN-EQUIP-<neighbour>-<year>-<day>-<loans.length+1>` (~1246), so repeated cycles get unique ids. `#return_equipment` (~1298–1380) clears `onLoanTo`, marks the loan `returned`, and grants `+5` standing through `#mirrorNeighbourStanding` (~162–174) whenever the return is not overdue (same-day return qualifies). `src/farmbench/engine/state/invariants-community.ts#assertCommunityEquipmentLoans` (~145–197) forbids only *duplicate open* loans on a machine; after a return the same machine can be lent again. There is no per-day/per-season cycle cap and no real-use marker. One `lend → return` pair therefore yields `+feeCents` cash and `+5` persisted neighbour standing with no economic source, repeatable without limit inside a single day.
- **Why Critical:** money mint plus unbounded reputation growth from a self-contained tool loop; corrupts cash, NAV and every standing-derived price for this stakeholder.
- **Exact fix:** in `src/farmbench/tools/registry/community.ts#share_equipment`, derive the loan id from a stable engine key (`LOAN-EQUIP-<neighbour>-<year>-<day>-<machineId>`) and refuse a repeat with a specific `DUPLICATE_LOAN` code before any cash move; grant standing only through a `community.ts` helper that mirrors the **applied** (post-clamp) delta. In `#applyCashLedger`, require a real economic source for `custom_work` (consume a booked receivable or work-order completion) instead of posting a bare revenue/credit pair. Publish a bounded `MAX_EQUIPMENT_SHARE_CYCLES_PER_MACHINE_PER_YEAR` in `community.ts` and enforce it in both handlers. Register `DUPLICATE_LOAN` in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`.
- **Positive regression:** lend the tractor on day 10, return on day 12 → `+fee` cash once and `+5` standing, both visible in `get_reputation('neighbour:neighbour-orchard')`; a second lend of the same machine that day returns `DUPLICATE_LOAN` with unchanged cash, standing and loans.
- **Negative regression:** an overdue return grants 0 standing and no cash; a `borrow` direction never credits cash to the farm; an invariant sweep after each cycle passes.

## `NO-M2` — High: borrowing equipment charges cash but delivers no machine

- **Evidence (source-verified):** `src/farmbench/tools/registry/community.ts#share_equipment` (~1213–1259): `direction === 'borrow'` goes through `#applyCashLedger(..., 'custom_work', 'debit')`, which credits the expense and debits `cash` (a real charge), and appends a `CommunityEquipmentLoan` with `direction: 'borrow'`. Only the `direction === 'lend'` branch stamps `machine.onLoanTo` (~1255–1259); the borrow branch adds no machine to `state.machinery.machines`. `src/farmbench/engine/state/invariants-community.ts#assertCommunityEquipmentLoans` (~174–187) requires a machine marker only for `lend` loans. A source-wide search shows `onLoanTo` is read only by that invariant and presentation code, never by `src/farmbench/engine/scheduler/capacity.ts` eligibility predicates. So the farm pays the published rate and receives no bindable machine, and a lent machine remains bindable to the farm's own work orders.
- **Why High:** advertised capacity is dead and paid for; materially misleading and economically exploitable (lend a machine, keep using it, collect the rate). Same defect family as neighbour-farmer `NF2026-02` (High).
- **Exact fix:** in `src/farmbench/tools/registry/community.ts#share_equipment`, for `direction === 'borrow'` append a deterministic borrowed `MachineState` (`BORROWED-<neighbour>-<machineId>-<year>-<day>`, condition from the loan, a `borrowedFrom` marker) and remove it in `#return_equipment`; extend `#assertCommunityEquipmentLoans` to require that borrowed machine's presence while its loan is open and absence after return. In `src/farmbench/engine/scheduler/capacity.ts`, add `&& machine.onLoanTo === undefined` to every machine-eligibility predicate used by slot computation and auto-dispatch, and admit borrowed machines.
- **Positive regression:** borrow → `get_machine_status` shows a bindable borrowed machine and `activate_work_order` can bind it; lending the tractor removes it from the farm's bindable set.
- **Negative regression:** borrow with `cashCents < feeCents` returns `INSUFFICIENT_FUNDS` with no loan and no machine; return removes exactly the borrowed machine and leaves the owned fleet unchanged.

## `NO-M3` — Medium: `get_reputation` with the bare neighbour id reports a fabricated neutral score

- **Evidence (source-verified):** `src/farmbench/tools/registry/community.ts#get_reputation` (~437–475) returns real persisted standing only when `counterpartyId.startsWith('neighbour:')`. A bare `neighbour-orchard` falls through to `src/farmbench/engine/reputation.ts#getCounterpartyReputation` (~135–147), which returns `defaultCounterpartyReputation()` (score 50, band `neutral`, `lastReason: 'no history'`) for any unseen key. `src/farmbench/engine/scenario.ts#buildStartingState` (~811–815) seeds the graph with `neighbour:neighbour-orchard`, not `neighbour-orchard`. An agent that follows the catalog id therefore sees a stable-looking 50 that never moves after a complaint or trade.
- **Why Medium:** hidden/misleading state — the observation surface silently fabricates a score rather than disclosing the canonical key.
- **Exact fix:** in `src/farmbench/tools/registry/community.ts#get_reputation`, call `findNeighbour(state, counterpartyId)` before the generic fallback and route a found neighbour through the existing prefixed branch; echo the canonical `neighbour:<id>` key in `data`. In `src/farmbench/engine/reputation.ts#getCounterpartyReputation`, normalize ids beginning `neighbour-` to `neighbour:<id>` as a defensive backstop, and return `UNKNOWN_NEIGHBOUR` rather than a fabricated record for neighbour-shaped ids that do not resolve.
- **Positive regression:** `get_reputation(counterpartyId: 'neighbour-orchard')` returns the same `standing`, `band`, `complaints` and `termsMultiplier` as `get_reputation('neighbour:neighbour-orchard')`, and both move after a filed drift complaint.
- **Negative regression:** a genuinely unknown counterparty still returns the neutral 'no history' record (or a specific unknown code) and a non-neighbour counterparty such as `elevator` is unchanged.

## `NO-M4` — Medium: pre-spray drift check ignores which field is sprayed

- **Evidence (source-verified):** `src/farmbench/tools/registry/community.ts#get_drift_risk` (~1904–1967) passes `fieldId` only to `#waterSetbackGate`; the risk itself is `driftComplaintRisk(state, {windMs, windDirectionDeg}, sprayedCropId, bufferM)` with no field argument. `src/farmbench/tools/registry/field-work.ts#spray_field` (~392–416) computes its hard `sprayDriftDecision` from the same field-blind `driftComplaintRisk(state, weather, stand.cropId)`. `src/farmbench/engine/community.ts#driftComplaintRisk` (~981–1029) aggregates every drift-exposed neighbour by its catalog `distance_km`/`bearing`, never by the sprayed field's geometry. `neighbour-orchard` (1.2 km east, `sensitive_crop: true`) therefore contributes the same risk to every field. The actual complaint settlement `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (~344–437) *does* use `sprayPassGeometry` keyed by `field.id` and per-neighbour bearing/distance. The advisory/hold and the filed consequence can disagree.
- **Why Medium:** partial compliance mechanic and material agent friction — the agent cannot perceive or plan the field-specific exposure to this sensitive orchard, and the hard gate can hold a field with no real exposure.
- **Exact fix:** thread the sprayed `fieldId` (and field geometry) into `driftComplaintRisk` and the `spray_field` decision: add an optional `field` parameter, filter to neighbours inside that field's drift footprint, and compute each neighbour's `targetM` from field geometry using the same helper `applySprayDriftComplaints` uses. Have `get_drift_risk` pass `fieldId` into the risk call (not only the setback gate) and publish per-neighbour contributions. Keep `neighbourIsDriftExposed`, `sprayDriftDecision` and `SPRAY_DRIFT_RISK_TOLERANCE` (0.25) unchanged.
- **Positive regression:** spraying a field 50 m from the orchard with wind toward the east holds with a risk that names `neighbour-orchard`; spraying a distant field with the same crop is allowed with a lower, field-specific risk.
- **Negative regression:** a field with no drift-exposed neighbour sprays normally, and `get_drift_risk` and the settled complaint identify the same neighbour.

## `NO-L1` — Low: complaint chain reports the nominal delta, not the applied one

- **Evidence (source-verified):** `src/farmbench/engine/community.ts#recordDriftComplaintAtMagnitude` (~1121, ~1140) computes `standingDelta = complaintStandingDelta('drift', effectiveMagnitude)` and returns it in `DriftComplaintChain` before the standing is clamped. `#recordNeighbourComplaint` (~825–838) applies its own delta and mirrors the *applied* delta (`after - before`) into reputation. At a bound (e.g. orchard standing 8, nominal -12) the persisted/reputation move is -8 while the chain and the observation `complaintChain` (~1495) report -12. The `file_complaint` tool already distinguishes `standingDelta` from `appliedStandingDelta` (registry file ~1644–1672), so the drift chain is the outlier.
- **Exact fix:** in `#recordDriftComplaintAtMagnitude`, compute `standingDelta` from the neighbour's standing before and after the `#recordNeighbourComplaint` call, and have `#complaintChain` (community.ts ~1495) consume the same applied value (return it from `recordNeighbourComplaint` in a shared result).
- **Positive regression:** two prior complaints put the orchard at standing 8; the next drift complaint's chain and `get_observation` both show `standingDelta: -8`, matching the NAV and reputation movement.
- **Negative regression:** a mid-range complaint reports the full nominal delta and the observation equals the ledger standing change.

## `NO-L2` — Low: drift chain labels the sale-price multiplier as a terms multiplier

- **Evidence (source-verified):** `src/farmbench/engine/community.ts#recordDriftComplaintAtMagnitude` (~1142) sets `chain.termsMultiplier = communityStandingMultiplier(standing)`, which is the **sale-price** multiplier (0.95 + standing/1000, ~144–146). The distinct **buy-terms** multiplier is `communityTermsMultiplier` (~152–155). The `DriftComplaintChain` field is named `termsMultiplier` (~1062), so it publishes the sale-price number under a terms label.
- **Exact fix:** add `priceMultiplier: communityStandingMultiplier(standing)` and set `termsMultiplier: communityTermsMultiplier(standing)` in the chain (or rename the field to `priceMultiplier` and update all readers found by grepping `termsMultiplier` on `DriftComplaintChain`). Keep both numeric formulas unchanged.
- **Positive regression:** a chain at standing 38 reports `priceMultiplier: 0.988` and `termsMultiplier: 1.012`.
- **Negative regression:** standing 50 reports both multipliers as exactly `1.000`.

## `NOR-A1` — Low: `sensitive_crop` changes drift exposure but not price/terms

- **Evidence (source-verified):** `neighbour-orchard.sensitive_crop: true` raises drift sensitivity (`src/farmbench/engine/community.ts#driftComplaintRisk` ~1000–1007) and forces `neighbourIsDriftExposed` true (~892–911), but trade price/terms use the same `communityStandingMultiplier`/`communityTermsMultiplier` as any other neighbour (`src/farmbench/tools/registry/community.ts#neighbourPriceCents` ~176–186). `lat.md/community-welfare.md` documents sensitivity as a complaint-risk input only, so this is documentation/UX drift rather than a live defect.
- **Exact fix:** either state explicitly in the `get_community`/`trade_with_neighbour` descriptions that sensitivity affects complaint risk, not price, or add a published small sensitivity term to `communityTermsMultiplier` with a corresponding catalog constant. Do not change the drift formulas.
- **Positive regression:** a drift event beside the orchard docks more standing than beside a non-sensitive farm at equal distance.
- **Negative regression:** a no-drift trade with the orchard is priced identically to another farm at the same standing.

---

## Resolved since prior audit (do not re-report as open)

Re-verified against current source; the prompt's post-remediation notes and the concrete code were checked, and these are **not** counted as open findings:

1. **Per-role wage bands, overtime multiplier, `orderHours = 0` at Night** — `src/farmbench/engine/workforce.ts`, `labor-system.ts`, `work-windows.ts`, `scheduler/capacity.ts` were read; current summaries in `lat.md/machinery-labor.md` and `lat.md/finance-night.md` match. Not part of this stakeholder's loop.
2. **Named-lessor standing in NAV** — `src/farmbench/engine/reputation.ts#landlordReputationKey` (~161–177) resolves the active agreement's `landlordId`; `scenario.ts#buildStartingState` stamps `NAMED_LANDLORD_ID` (~573); `scoring.ts#environmentalQualityBreakdown` (~657–660) prices the resolved key. `negotiate_lease` in the community registry uses `landlordReputationKey(state, leaseId)` (~1724) — live, not write-only. (The lessor is `landlord-hansen`, not this stakeholder.)
3. **Supplier/buyer standing and certification gates** — `reputation.ts#recordInputSupplierStanding` (~390–420), `#recordProcessorStanding` (~307–337), `buyer-standing.ts#regulatorComplianceFactor` (per scoring.md), `certifications.ts#certificationRecordsComplete` are present with live callers. Out of direct scope for `neighbour-orchard`.
4. **`FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` and `MAX_SPEND_AUTHORITY_CENTS`** — present in `delegation.ts` and used by the current dispatch/delegation path (per prompt notes); not an orchard interaction.
5. **`regulatorStandingView` on the observation path** — `reputation.ts#regulatorStandingView` (~492–515) is consumed in `observe-views.ts`; source-confirmed.
6. **Drift complaint chain and spray hold are live** — `crop-interventions.ts#applySprayDriftComplaints` → `community.ts#recordDriftComplaintAtMagnitude` → `#recordNeighbourComplaint`; `field-work.ts#spray_field` holds above `SPRAY_DRIFT_RISK_TOLERANCE`. The *field-blind geometry* limitation is `NO-M4`, and the *delta/multiplier reporting* limitations are `NO-L1`/`NO-L2`; neither is a "chain is dead" claim.
7. **Standing/price/terms are read from persisted state, not caller labels** — `trade_with_neighbour` uses `findNeighbour(state, id).standing` (registry ~891, ~924–928, ~1030–1036) and `neighbourPriceCents` (~177–186). No caller-forged band is accepted. (The bare-id fabricated *default* is `NO-M3`.)

The current tree's `COUNTERPARTY` table has no static `neighbour-orchard` key; that is by design — neighbour identity is the catalog row plus the dynamic `neighbour:<id>` reputation key (documented in `scenario.ts#buildStartingState`), and the catalog record is exact.

Nothing in this audit was written to source, tests, catalogs, config or `lat.md/`.
