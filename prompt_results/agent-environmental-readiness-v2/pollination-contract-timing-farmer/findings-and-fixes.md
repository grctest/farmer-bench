# Findings and fixes - pollination contract timing (re-audit)

Severity-ranked. Evidence is **source-verified** unless labelled otherwise
(**committed-artifact**, **historical**). No runtime probe, full-season run,
test or provider was executed in this re-audit; every conclusion comes from
reading `lat.md`, `README.md`, `src/` and the generated tool reference.

Lens: rental windows and actual crop flowering must align, or settlement
collapses to a booking fee. Assumed horizon: one 365-day crop year
(`yearIndex 0`), as the prompt specifies.

## Resolved since previous audit

The previous audit had six findings (H1, M1-M3, L1-L2). Against current code:

- **0 fully resolved.**
- **2 partially resolved:**
  - *M1 (offer ids)* - ids still embed GDD-derived days
    (`registry-apiary-contracts.ts#pollinationOffers` lines 178, 196), but cash
    legs are now once-keyed on a weather-independent offer identity
    (`apiary-booking-fee.ts#pollinationOfferKey`, `pollinationDepositOnceKey`)
    and a stale id returns the fresh one (`STALE_OFFER`,
    `registry-apiary-contracts.ts` lines 360-379).
  - *L2 (fee modifiers not itemised)* - settlement now persists `feeFactor`,
    `settlementRiskFactor` and a `deliveryBasis` string
    (`bees.ts#createApiarySystem` lines 1844-1876), but the numeric terms are
    still not shown before acceptance and the risk-mismatch note fires on
    essentially every contract.
- **4 still present:** H1 (free hive relocation), M2 (no pre-acceptance
  overlap projection), L1 (arbitrary colony selection) and the old M2
  (unlabelled no-stand fallback offer, now L9 - kept as designed by BP-07).

Separately verified as working in current code: stand-GDD-projected offers,
flowering-gated delivery, the 25% booking fallback, once-keyed deposit/refund/
settlement legs, and colony-loss reconciliation of accepted contracts
(`bees.ts#reconcileApiaryContractsAfterColonyLoss` lines 984-1049).

## High

### H1. Contract acceptance relocates hives for free and bypasses the hive-move gate

**Status:** Still present (previous audit H1). The remediation added a seam
write that makes it worse.

- Evidence: `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
  accept branch (lines 505-519) writes `fieldId: offer.fieldId` directly onto
  each contracted colony's `apiarySeams` row. It never calls
  `requireStandPlan`, `hiveMoveStress` or `repositionCost`, and needs no bee
  chore worker - the paid, gated path is
  `registry-livestock-bees-actions.ts#manageBeesPlace` lines 124-159 and
  `#manageBeesReposition` lines 1220-1388 with
  `registry-apiary-upkeep.ts#requireStandPlan` lines 120-151. Delivery then
  reads the seam: `bees.ts#createApiarySystem` lines 1712-1736.
- Impact: serving a contract costs nothing - no move, no transport, no stress,
  no stand plan, no labour - and hives are counted as delivered to a field
  they were never moved to. The write can also overwrite a `fieldId` that a
  real paid move established.
- Fix: do not write seams during acceptance. Require each contracted colony to
  already carry `seam.fieldId === offer.fieldId` (or a `standPlanId`) from a
  briefed `place`/`reposition`, or book the move inside acceptance
  (`repositionCost` + `hiveMoveStress` + chore availability). Otherwise reject
  with `STAND_PLAN_REQUIRED`.

### H2. Delivered settlement requires the stand to be flowering on the end day, so a real bloom overlap can still settle at the booking fee

**Status:** New.

- Evidence: `src/farmbench/engine/bees.ts#createApiarySystem` lines 1712-1729:
  a colony is delivered only if its field's stand is `flowering` **at
  settlement** and `bloomOverlapDays > 0`. The offer end day is the 70% GDD
  projection (`registry-apiary-contracts.ts#pollinationOffers` lines 94-108),
  and `phenology.ts#stageForGdd` (lines 534-548) leaves `flowering` at 70%.
  On the projected end day accrued GDD is `>= 0.7 * gddTarget` by the ceil
  arithmetic, so under the offer's own projection the stand has already
  entered `grain_fill` when settlement runs (Night of `endDay`).
- Impact: for ordinary stands (repeat-cut flower stands hold `flowering` past
  70%), the tighter the timing (accepting the whole projected window), the
  more likely settlement sees `grain_fill` and pays only the booking share.
  Delivery is possible only when actual GDD lags the acceptance-day rate -
  i.e. cooler weather than projected.
- Fix: define delivery as `bloomOverlapDays > 0` plus live colonies at
  settlement; drop the end-day flowering conjunct (it duplicates overlap). If
  the conjunct is kept, extend the offer window past the flowering midpoint
  with a weather buffer.

### H3. Future-year contract acceptance books a 25% advance that a one-year run never settles or reverses

**Status:** New.

- Evidence: offers roll to `yearIndex + 1` when a contract already exists or
  the season has passed (`registry-apiary-contracts.ts` lines 144-152).
  Acceptance does not require the offer year to equal the clock year, and the
  invariant only constrains `acceptedDay < startDay` for same-year contracts
  (`invariants-livestock.ts#assertApiaryContracts` lines 789-790). The booking
  deposit is posted at acceptance as a **cash debit** - cash is an asset, so a
  debit increases it (`ledger.ts` line 21; acceptance lines 520-540). Final
  settlement only runs in `contract.yearIndex` (`bees.ts` lines 1704-1711),
  `cancel_contract` refuses a contract from another year
  (`registry-apiary-contracts.ts` lines 273-286), and no end-of-run settlement
  closes open contracts. The acceptance liquidity gate also requires
  `cash >= feeDepositCents` (lines 467-480) even though the posting increases
  cash - the check treats the advance as an outflow.
- Impact: inside a 365-day run, accepting a next-year offer receives 25% of
  the fee in cash with no delivery obligation that can settle. It is a free
  option: kept if the hives survive winter, refunded (net zero) if winter
  loss cancels the contract. It rewards signing, not pollination timing.
- Fix: refuse acceptance when `offer.yearIndex !== state.clock.yearIndex`
  (or beyond the configured run horizon); allow cancelling future contracts;
  and settle/close accepted contracts at run end.

## Medium

### M1. Offer ids still embed mutable GDD-derived days

**Status:** Still present (previous audit M1), mitigated.

- Evidence: `registry-apiary-contracts.ts#pollinationOffers` lines 178
  (`POLL-${yearIndex}-${fieldId}-${startDay}-${endDay}`) and 196.
  `apiary-booking-fee.ts#pollinationOfferKey` parses the trailing day pair as
  the stable identity, and `STALE_OFFER` returns `freshOfferId`
  (`registry-apiary-contracts.ts` lines 360-379).
- Impact: a bookmarked id disappears as GDD accrues; an agent must retry with
  the fresh id and cannot correlate offers across days.
- Fix: use a stable `(year, field, crop, revision)` id and carry the projected
  window as data; keep the day-suffix parser only as a migration alias.

### M2. No projected bloom overlap before acceptance; offer and field projections disagree

**Status:** Still present (previous audit M3).

- Evidence: offers project the window from **one day's** GDD
  (`registry-apiary-contracts.ts` lines 79-108). Field status projects
  flowering from a fixed `CALIBRATED_DAILY_GDD = 12`
  (`phenology.ts` lines 15, 22-71; `observability.ts` lines 713-722, marked
  advisory). `phenology.ts#projectedAnthesisDayPercentiles` (lines 78-104)
  exists for weather-series p10/p50/p90 but has no production caller.
- Impact: the agent cannot tell whether the offer window overlaps actual
  flowering, and the two published projections can disagree by days.
- Fix: project the offer with a real daily GDD series (`weatherForRunDay` for
  each future day) and publish `projectedBloomStart`, `projectedBloomEnd` and
  `projectedOverlapDays` (advisory) on the offer, re-quoted daily.

### M3. Settlement fee modifiers are stale or arbitrary and invisible at acceptance

**Status:** New.

- Evidence: `bees.ts#createApiarySystem` lines 1780-1787 multiply the fee by
  `settlementRiskFactor` from the **offer-time label**
  (`POLLINATION_SETTLEMENT_RISK_FACTORS` lines 457-474) and by `forageScale`
  computed from the weather on the **settlement day only** (lines 1766-1775).
  Any acceptable stand offer is pre-bloom (the acceptance gate rejects a
  started window), so its label is `projected bloom from <stage>` -> 0.85
  (except repeat-cut flower stands that report `crop in bloom`). Offers expose
  only the text label (`registry-apiary-contracts.ts` lines 124-129), not the
  numeric factor.
- Impact: a perfectly aligned contract is silently docked 15% by a label
  captured weeks earlier, and more by whatever the weather is on the end day.
  The agent cannot price the decision at acceptance.
- Fix: publish the numeric expected fee factor on the offer, derive it from
  realized overlap and a window-average forage index, and re-quote daily. Do
  not price an advisory label captured at signing.

### M4. Field-status hive need mixes per-acre density with absolute hive count

**Status:** New.

- Evidence: `src/farmbench/tools/registry/observability.ts` lines 797-814:
  `hivesRequired = requiredHivesPerAcre(stand.cropId)` (hives/acre) but
  `hivesEffective = hives` (absolute count) and
  `deficit = ... || hives < hivesRequired`.
- Impact: a 100-acre pumpkin field needs 100 hives, yet the readout reports
  `hivesRequired: 1` and shows no deficit with one hive. It understates hive
  need exactly when the contract's coverage factor matters.
- Fix: `hivesRequired = Math.ceil(field.acres * requiredHivesPerAcre(cropId))`
  and keep the per-acre density as a separate named field.

### M5. Delivery and overlap are not tied to the contract's field

**Status:** New.

- Evidence: `bees.ts#createApiarySystem` lines 1568-1570 (overlap) and
  1712-1729 (delivery) use only `seam.fieldId`. `contract.fieldId` is used
  only for spray evidence/coordination (lines 1738-1760).
- Impact: after acceptance the agent can (paid) reposition the hives to a
  different flowering field and the contract settles as delivered; overlap can
  likewise be credited from a field the contract never named.
- Fix: when `contract.fieldId` is defined, require `seam.fieldId ===
  contract.fieldId` for both overlap and delivery; only field-less fallback
  contracts may match any seamed field.

### M6. `accept_contract` bypasses the 40-seam bound and can clobber or delete seams

**Status:** New.

- Evidence: `registry-apiary-contracts.ts` lines 507-518 push seams without
  `.slice(-40)`, while `upsertApiarySeam` bounds them
  (`registry-apiary-upkeep.ts` lines 97-114), the bound is
  `FOUNDATION_BOUNDS.maxApiarySeams = 40` (`foundation-seams.ts` line 14) and
  the invariant throws above it (`invariants-foundation.ts` line 539).
  `cancel_contract` removes whole seams for the released colonies
  (`registry-apiary-contracts.ts` lines 287-289, 331-334), discarding
  `siteKind`, `standPlanId`, extraction/storage capacity - the
  BP-05 test only asserts `apiarySeams == []` for a fixture whose seam was
  contract-only (`contractors-beekeeper-pollination-contract.test.ts` line 353).
- Impact: a contract with more hives than the remaining seam budget produces
  an invariant failure after the deposit posting; cancelling a contract
  destroys unrelated hive-move/storage state.
- Fix: stop writing seams in acceptance (H1). If a briefing is kept, route it
  through `upsertApiarySeam`, bound it, and on cancel clear only the fields the
  contract set (e.g. `fieldId` when it equals the contract field), preserving
  the rest.

### M7. No alert or notice for offer windows or contract settlement

**Status:** New.

- Evidence: `bees.ts#apiaryAlerts` (lines 842-966) has no contract or offer
  entries; `observe-alerts.ts` has no pollination-contract alert. Observation
  exposes only per-colony `bloomOverlapDays`/`deliveryBasis`/`settlementRisk`
  after a contract already includes the colony (`observe-views.ts` lines
  4472-4489). `profit-opportunities.ts` line 156 is a static catalog hint.
- Impact: offers vanish from `manage_bees offers` once the window starts
  (acceptance gate, `registry-apiary-contracts.ts` lines 399-413), so an
  agent that does not poll daily can miss the whole opportunity; a contract
  end day can pass unnoticed.
- Fix: emit an apiary alert with `enablingTool: manage_bees` when an offer's
  `startDay` is within 7 days and when an accepted contract's `endDay` is
  within 7 days; add contract start/end to `ApiaryObservation`.

### M8. The published `manage_bees` schema omits `hiveCount`, which `accept_contract` requires

**Status:** New.

- Evidence: `docs/reference/tools/apiary.json` (`manage_bees` properties:
  `action`, `cancelFeeCents`, `colonies_foraging`, `contract_id`, `dry_run`,
  `extraStorageKg`, `from_day`, `inspect`, `offerId`, `smokeIndex`,
  `smokeTaintPct`, `storageBookedLb`, `supers_on`, `verb` - no `hiveCount`,
  `fieldId` or `cropId`). `mutationToolArgKeys` keeps only keys whose words
  appear in the tool description (`registry.ts` lines 391-413), and the
  `manage_bees` description (`tools/livestock/apiary.ts` line 51) never says
  hives. `accept_contract` rejects a missing `hiveCount`
  (`registry-apiary-contracts.ts` lines 414-420).
  `tests/unit/tools/wave-a-schema-fallbacks.test.ts` lines 32-35 expects
  `hiveCount`/`site` to be present, so that expectation is unmet in this tree
  (or the generated artifact is stale). Runtime validation still accepts the
  key through `VALIDATION_ARG_KEYS`.
- Impact: a schema-strict provider/caller cannot express the required argument
  for the core acceptance action; the agent only learns it from an error.
- Fix: add `hiveCount`, the `fieldId`/`cropId` filters and `siteKind` to the
  `manage_bees` description or give it a hand-written input schema; regenerate
  `docs/reference/tools/apiary.json`.

### M9. One contract per year: offers silently roll to the next year after the first acceptance

**Status:** New.

- Evidence: `registry-apiary-contracts.ts` lines 144-152 increments
  `yearIndex` whenever any contract exists for the projected year;
  `DUPLICATE_YEAR` for an existing same-year contract is only returned in the
  stale-offer branch (lines 380-392; the later `DUPLICATE_YEAR` at lines
  452-466 is a deposit-once-key check), while the invariant explicitly supports
  several non-overlapping contracts per year (`invariants-livestock.ts` lines
  851-866). The rolled offer reuses the
  current stand's GDD projection (lines 94-108) and current-year weather
  (line 82) under a next-year label.
- Impact: an undocumented hard cap of one contract per year, and after it the
  only offers are next-year ones (see H3). A second field blooming later in the
  same year cannot be contracted.
- Fix: decide the policy. If one per year is intended, document it and reject a
  second acceptance explicitly. If not, key offers by field and stop shifting
  the year; project next-year offers from next year's weather or suppress them.

### M10. Offers are generated for failed stands

**Status:** New.

- Evidence: `registry-apiary-contracts.ts#pollinationOffers` (lines 71-135)
  never checks `stand.stage === 'failed'`; failed stands persist with their GDD
  fields (`phenology.ts#advanceCropStandTick` lines 729-731).
- Impact: a pre-bloom offer can be accepted on a dead stand, reserving hives
  for a contract that can never deliver and consuming the one-contract slot.
- Fix: skip `stand.stage === 'failed'` when generating offers.

### M11. Contract coverage counts colonies, not effective hives

**Status:** New (matches the older F38-05 index entry).

- Evidence: `bees.ts#createApiarySystem` lines 1776-1779:
  `coverage = min(1, fulfilledColonies / requiredHives)`, where
  `fulfilledColonies` is a raw count of delivered colony ids that pass only
  `population > 0 && healthPct > 0` (lines 1730-1735). The actual pollination
  benefit is health/placement weighted via `rentedHivesForField`
  (lines 803-829, used by agronomy/harvest).
- Impact: ten nearly-dead colonies satisfy coverage at full fee while giving
  almost no pollination - the settlement and the yield effect use different
  hive measures.
- Fix: compute coverage from the same health/placement-weighted hive count
  (`rentedHivesForField` for the target field), or require a minimum colony
  health/population to count a delivered colony.

### M12. Settlement records gross cents that can differ from cash, and the invariant re-derives from the persisted `feeFactor`

**Status:** New.

- Evidence: the deposit is received at acceptance, and settlement pays only
  `max(0, settlementCents - depositAppliedCents)`
  (`bees.ts#createApiarySystem` lines 1791-1832). So cash settled is
  `max(deposit, settlementCents)` while the contract records only
  `settlementCents`. The invariant recomputes `settlementCents` from
  `contract.feeFactor` (`invariants-livestock.ts` lines 823-847), a persisted
  value with no bound or independent derivation.
- Impact: a delivered contract can record a settlement below the cash actually
  received (or below the booking alternative), and a corrupted `feeFactor`
  passes the invariant. The agent cannot reconcile contract accounting.
- Fix: persist `cashSettledCents` alongside `settlementCents`, reconcile the
  deposit in the invariant, bound `feeFactor` to 0..1, and re-derive it from
  persisted terms rather than trusting it.

## Low

### L1. Colony selection is arbitrary

**Status:** Still present (previous audit L1).

- Evidence: `registry-apiary-contracts.ts` lines 436-444: `.slice(0, hiveCount)`
  over live unreserved colonies, ignoring placement, site quality, health and
  proximity to the target field.
- Fix: rank by placement factor/site quality, prefer colonies already seamed to
  the target field, then health/population.

### L2. Fee terms are only partially itemized, and the risk-mismatch note nearly always fires

**Status:** Partially resolved (previous audit L2).

- Evidence: `bees.ts` lines 1841-1843 sets `riskMismatch` when
  `!deliveryBasis.includes(contract.settlementRisk)`; `deliveryBasis`
  (line 1835) is built from colony/overlap/forage/coordination/spray text and
  never contains the risk label, so any contract with a risk label gets the
  "differs" note. Numeric `feeFactor`/`settlementRiskFactor` are persisted
  after settlement but not shown at offer time.
- Fix: put the numeric terms on the offer and the result; either include the
  risk label in the basis or drop the string-containment check.

### L3. Projection constants and inputs are duplicated

**Status:** New.

- Evidence: `registry-apiary-contracts.ts` lines 94-99 hardcode `0.5`/`0.7`
  instead of `phenology.ts#STAGE_GDD_FRACTIONS` (lines 180-189, whose comment
  says the fractions are canonical); one day's GDD is repeated for the whole
  projection (lines 85-93); next-year offers use current-year weather
  (line 82); `boundedDay` clamps windows to day 365 (lines 54-56).
- Fix: use `STAGE_GDD_FRACTIONS.flowering/grain_fill`, iterate real future
  weather per day, use the offer's own year for weather, and project across the
  year boundary instead of clamping.

### L4. `stageForGdd` is used instead of the stand's own stage authority

**Status:** New.

- Evidence: `registry-apiary-contracts.ts` lines 109-112,
  `bees.ts` lines 1103 and 1723, and
  `registry-livestock-bees-actions.ts` line 1591 call raw
  `stageForGdd(stand.gddAccrued, stand.gddTarget)` while
  `phenology.ts#stageForStandGdd` (lines 650-675) applies flower-cut and
  vernalization rules. Currently benign for sensitive crops (winter wheat has
  no pollination sensitivity), but the two definitions already diverge for
  repeat-cut flowers.
- Fix: read the persisted `stand.stage` or call `stageForStandGdd` everywhere
  flowering is judged.

### L5. Duplicate drift authorities and a test-only projection helper

**Status:** New.

- Evidence: `bees.ts#beeDriftExposureFactor` (lines 203-262, geometric, used by
  the daily apiary tick at line 1199) versus
  `apiary-quality.ts#driftExposureForPlacement` (lines 866-873, neighbour
  proximity, used by `registry/foundation.ts` line 888 and
  `observe-views.ts` line 4358). `phenology.ts#projectedAnthesisDayPercentiles`
  (lines 78-104) is called only from tests.
- Fix: make the advisory readout call the same exposure function the tick
  settles, and wire the anthesis percentiles into the offer/field projection.

### L6. No standing consequence for a booking-only settlement

**Status:** New (stage-6 gap carried).

- Evidence: `bees.ts` lines 1952-1965 only reward delivered contracts
  (`postCustomWorkStanding`); a booking settlement leaves reputation and
  neighbour standing untouched.
- Fix: dock beekeeper standing for a no-delivery contract that held slots, or
  reflect the missed contract in `derivedApiaryBuyerStanding`.

### L7. Documentation gap for the offer/accept/settlement flow

**Status:** New.

- Evidence: `lat.md/livestock.md` documents only the booking-fee fallback
  (lines 77-85); `lat.md/events-markets.md` has no pollination-contract
  material despite the prompt pointing there; no lat.md entry covers
  `pollinationOffers`, `accept_contract` or the delivery gate.
- Fix: add an Apiary contracts section covering offer projection, acceptance
  gates, delivery criteria, fee factors and deposit/cash semantics.

### L8. The field-less fallback offer cannot be accepted during the entire nectar season

**Status:** New (matches the older F38-07 index entry).

- Evidence: during the nectar season the fallback carries `calendarBloom` ->
  `observationOnly: true` (`registry-apiary-contracts.ts` lines 136-143,
  202), and acceptance rejects `observationOnly` or a started same-year
  window (lines 399-413). A farm with no sensitive stands can therefore only
  book the fallback before day 60 or for next year after day 240.
- Impact: the one contract available to a no-stand farm is unusable exactly
  when the season it covers is running.
- Fix: allow accepting a fallback offer mid-season (it is a live season
  window), or generate a fresh window from today to the nectar-season end and
  mark it as a partial-season rental.

### L9. The no-stand fallback offer is unlabelled speculative

**Status:** Still present (previous audit M2); design-intended per BP-07.

- Evidence: `registry-apiary-contracts.ts` lines 194-207 returns a
  nectar-season offer with no stand and no `speculative` marker. The BP-07
  test explicitly accepts it (`contractors-beekeeper-pollination-contract.test.ts`
  lines 419-430).
- Impact: it can only settle as booking unless hives are already seamed to a
  flowering field; the agent cannot see that from the offer.
- Fix: mark it `speculative: true` / `settlement: 'booking-only-unless-seamed'`
  and show the conditions under which it could deliver.
