# Stage 8 — Beneficial and wildlife interaction

**Verdict: Fully functional.** Beneficial suppression is a live settlement seam
on aphid pressure; wildlife uses the same economic-threshold authority as an
optional trailing factor. Evidence class: **source-verified** (static; no runtime probe).

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed — profiles and tool | Pass | `beneficials.ts#BENEFICIAL_PROFILES:21–54` (lady beetle/lacewing target `soybean_aphid`); `field-work.ts#release_beneficials:1721–1799` | source-verified |
| Reachable — gates | Pass | Crop-target gate `beneficialTargetsCrop:315–322`, cap `MAX_BENEFICIAL_RELEASES_PER_FIELD=6` (152–154), cash check (172–174), duplicate-release refusal (`field-work.ts:1745–1759`) | source-verified |
| Executed — purchase + record | Pass | `beneficials.ts#releaseBeneficials:129–217` posts `crop_protection`/`cash` ledger pair, stores capped release, consumes optional input lot | source-verified |
| Effective — live suppression on aphid pressure | Pass | `agronomy.ts#fieldPestSuppression:844–862` → `beneficials.ts#cropRelevantBeneficialSuppression:331–353` → `beneficialSuppression:356–379`; called with `pestProfileIdsForPressure(...)` at `agronomy.ts:1715–1741`; factor enters `fieldPestQuality:1060–1061,1103` | source-verified |
| Advisory helper correctly separated | Pass | `beneficialFieldFactor` without `pestId` (`beneficials.ts:279–299`) is used in `activeBeneficialReleaseView:271` and `scout_field:790–794`; settlement uses the crop/pest-aware path | source-verified |
| Wildlife shares threshold authority | Pass | `wildlife.ts#economicThresholdForSpecies:320–337` calls `pests.ts#economicThresholdPressure:1124`; `wildlifeFieldFactor(field,clock,seed)` passed to `fieldPestQuality` (`agronomy.ts:1742`) | source-verified |
| Winter-kill / cap recovery | Pass | `isActiveBeneficialRelease:75–84` counts only same-year active records; unique ids via `core/ids.ts#uniqueBeneficialReleaseId` (`beneficials.ts:179`) | source-verified |
| Observable | Pass | `activeBeneficialReleaseView:246–275` publishes id, targets, days remaining, suppression, `enablingTool:'release_beneficials'`; `get_wildlife_status`/`scout_wildlife` | source-verified |
| Settled / durable | Pass | Release ledger once per call; quality effect persists in `stand.cumulativeQuality`; no cash mint | source-verified |

## Complete trace

- **Public tool/action and schema:** `release_beneficials` (field_work, M/A/E,
  order 24.6, aliases `beneficialId`/`beneficial_id`, `lotId`/`lot_id`);
  `manage_bees`/wildlife tools not required for aphid. Required args enforced
  (`lat.md/tool-domains.md:51`).
- **Registration and availability:** single `release_beneficials` entry; no
  placeholder/shadow; provider-visible.
- **Handler:** `field-work.ts#release_beneficials.invoke:1730–1797` validates id,
  duplicate, lot, then `releaseBeneficials`; returns `suppression` from the same
  crop-aware authority used by settlement (1787–1793).
- **Engine mutation:** ledger posting, field `beneficials` record, optional lot
  decrement (`consumeBeneficialLot:220–229`); suppression reduces `(1−quality)` by
  the strongest targeted efficacy, floored at `MIN_SUPPRESSION=0.4` (63, 376–378).
- **Scheduler/Night caller:** no work order — a direct paid field record; the
  nightly agronomy pass reads it via `fieldPestSuppression` (`agronomy.ts:1715–1741`).
- **Persisted state and invariants:** `field.beneficials[]` bounded at 6 active
  records per field; `state/invariants-extra.ts` covers beneficial seams
  (`lat.md/tests/unit.md:239–241` historical lead only).
- **Observation/alert:** `activeBeneficialReleaseView` and `beneficialExpiryAlerts`
  (`observe-views.ts:5051`) surface releases and enabling tools.
- **Ledger/NAV settlement:** `crop_protection` debit / `cash` credit
  (`beneficials.ts:185–197`); no double charge on replay (same-day duplicate refusal).
- **Exact source symbols:** `beneficials.ts#BENEFICIAL_PROFILES:21`,
  `#releaseBeneficials:129`, `#beneficialSuppression:356`,
  `#cropRelevantBeneficialSuppression:331`, `#beneficialFieldFactor:279`,
  `#isActiveBeneficialRelease:75`; `agronomy.ts#fieldPestSuppression:844`,
  `:1715–1741`; `wildlife.ts#economicThresholdForSpecies:320`;
  `field-work.ts#release_beneficials:1721`.

## Note (SA-03 cross-link)

Because `pestProfileIdsForPressure` is the guild authority for beneficial
suppression (`agronomy.ts:1723–1740`), a lady-beetle release targeting
`soybean_aphid` is credited whenever insect pressure is present in the component
vector — even if the single-guild quality path (stage 6) zeroes that pressure.
Fixing SA-03 should keep both consumers on the same multi-guild pressure map so
the release's benefit is not applied to a pressure the quality path ignores.
