# Potato PVY / blackleg - findings and fixes (fresh audit)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Prior ids are preserved where the independently re-derived finding matches.

---

## PP-1 - No persisted pressure or loss channel for either provisional disease (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:544-546` (`profileForCropState` excludes provisional profiles without `includeProvisional`), consumed by `src/farmbench/engine/crop-zones.ts:1931` and `src/farmbench/engine/agronomy.ts:1638-1650`; declared scope `pests.ts:437-441`; harvest has no PVY/blackleg branch (`src/farmbench/engine/crop-completion-harvest.ts:936-1074`).
- **Why it matters:** neither profile can write `stand.infectionPressure`, `field.cropQuality`, a lot stamp or a grade. Their only live surfaces are the advisory scout card and the forecast alert. This is honestly documented but means the entity is not simulated end to end.
- **Exact fix:** add a dedicated persisted pressure channel keyed by profile id (bounded, stamped on the stand/field like `infectionPressure`), have `cropWeatherStress` select provisional profiles for observation only, and add PVY/blackleg grade terms to the potato harvest overlay gated on `provisional` provenance; or keep advisory-only and publish `implemented: false` in every readout.
- **Positive regression:** a potato stand with high PVY pressure persists a bounded PVY channel and settles a lower grade.
- **Negative regression:** late blight settlement is unchanged when the PVY channel is zero.

---

## PP-2 - Published treatment cost is never charged and there is no distinct treatment (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:442-472` (costs), `src/farmbench/engine/agronomy.ts:773-815` (`pestTreatmentChargeCents` only on weed completions with a settled profile), `src/farmbench/engine/crop-operations.ts:932-971` (spray charges product value).
- **Why it matters:** 3,800¢ and 3,200¢ per acre are used only in advisory threshold math; no action charges them from state and no action distinguishes PVY/blackleg from late blight.
- **Exact fix:** either implement a profile-specific treatment charge on matching `spray_field` passes or mark the cost `advisoryOnly: true` in `pestEpidemiologyAdvice` output so no agent budgets it as a real cost.
- **Positive regression:** a PVY-targeted treatment debits exactly 3,800¢/acre from state.
- **Negative regression:** an untargeted fungicide posts the ordinary product cost only.

---

## PP-3 - Provisional provenance missing from the scout card, and alert surfaces disagree (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work-advisory.ts:257-287` (no `provisional` in the returned epidemiology), `src/farmbench/engine/pests.ts:667-677` (threshold alert excludes provisional), `src/farmbench/engine/observe-alerts.ts:2084-2099` (forecast alert labels it).
- **Why it matters:** the same profile is labelled `provisional-advisory` in one alert and presented as ordinary in the scout card, and it never produces the threshold alert that the action threshold implies.
- **Exact fix:** add `...pestProfileDisclosure(input.profile)` to the `pestEpidemiologyAdvice` return, and either include provisional profiles in `pestObservationAlerts` with the label or state the exclusion in the scout card.
- **Positive regression:** the scout card for PVY shows `provisional: true, label: 'provisional-advisory'`.
- **Negative regression:** late blight shows `provisional: false` and keeps its threshold alert.

---

## PP-4 - The "shadowed by late blight" premise only holds in late blight's window (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:535-559` (strict-greater tie-break, insertion order) with late blight at `:422`, PVY at `:442`, blackleg at `:457`; stage gates `:435`, `:454`, `:470`.
- **Why it matters:** at emergence late blight is not susceptible, so the advisory path names PVY first; only from vegetative onward does late blight shadow both. The prompt's claim (and its line reference 184-188, now 437-441) is imprecise.
- **Exact fix:** document the per-stage first-match order in the profile comment (or sort by explicit priority rather than insertion order).
- **Positive regression:** an emergence scout names PVY and a vegetative scout names late blight, both deterministic.
- **Negative regression:** a potato stand at flowering never names a provisional profile while late blight is susceptible.

---

## PP-5 - No beneficial or wildlife interaction names these pests (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/beneficials.ts:24-57` (targets only `soybean_aphid`/`corn_rootworm`), `:149-151` (release refusal), `src/farmbench/engine/agronomy.ts:1687-1692`.
- **Why it matters:** the documented beneficial-suppression path is inert for PVY/blackleg, so the only non-chemical lever an agent might look for does not exist.
- **Exact fix:** add a provisional beneficial profile targeting one of these ids, or make the refusal data list the supported guilds.
- **Positive regression:** a targeting release is accepted and lowers suppression.
- **Negative regression:** an unrelated release is refused with no ledger move.

---

## Summary

| Finding | Severity |
|---|---|
| PP-1 | Medium |
| PP-2 | Medium |
| PP-3 | Low |
| PP-4 | Low |
| PP-5 | Low |

Counts: 0 Critical, 0 High, 2 Medium, 3 Low. Runtime was not re-probed.
