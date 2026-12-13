# Findings and fixes - lady beetle release

All findings are **source-verified** (no runtime probe). Severity counts: 0 Critical, 0 High, 1 Medium, 4 Low.

| ID | Severity | Stage | Summary |
|---|---|---|---|
| LB-01 | Medium | 4 | Settlement suppression applies only when the settled pest profile is `soybean_aphid`; tool result always advertises suppression |
| LB-02 | Low | 2 | Per-acre release charge does not account for a consumed per-each input lot |
| LB-03 | Low | 3 | `lat.md` attributes settlement suppression to `beneficialFieldFactor` |
| LB-04 | Low | 5 | Inclusive window gives 31 active days; year-boundary clamp |
| LB-05 | Low | 6 | No expiry alert; poll-only disclosure |

## LB-01 - Settlement applies the release only when the settled profile is the target

- Severity: Medium. Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1687); `src/farmbench/engine/pests.ts#profileForCropState` (514-561); `src/farmbench/tools/registry/field-work.ts` (1786-1791).
- Why: `fieldPestSuppression(field, cropId, clock, [settledProfile.id])` narrows the crop-aware suppression to the one profile settlement modelled that day. A lady-beetle release on a soybean field whose dominant pressure is white mould returns no benefit at harvest, while the release result computes `suppression` from the release's own target ids and reports 0.65. The agent is shown an effect that may never settle.
- Fix: pass all active guild ids with pressure (or apply each guild's factor before profile selection) in `agronomy.ts`; alternatively return the settled profile id and a `suppressionApplies` flag from the handler.
- Positive regression: soybean field with aphid and white-mould pressure above threshold, lady-beetle release -> harvested pest quality reflects the aphid suppression regardless of the settled profile.
- Negative regression: no release -> quality unchanged; a release with no target guild present -> no suppression claim.

## LB-02 - Per-acre release band vs per-each input lot

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (172-175, 202); `src/farmbench/catalog/data/products/bee_supply.json` (66-79).
- Why: the release charges `acres * 1800c` and also consumes a `beneficial:lady_beetle` lot priced 1800c "each" when present, with no offset. The handler now discloses `priceBasis: 'per_acre'` and `acres`, but the double charge remains.
- Fix: let a consumed lot offset the cash charge, or remove lot consumption and sell the lot in per-acre units.
- Positive regression: one lot + 10 acres -> exactly one pricing authority charges and the lot is decremented once.
- Negative regression: no lot -> the per-acre charge is unchanged; a rejected release consumes no lot.

## LB-03 - `lat.md` attributes settlement suppression to `beneficialFieldFactor`

- Severity: Low. Evidence class: source-verified.
- Where: `lat.md/precision-agronomy.md` (line 65).
- Why: the settlement path is `fieldPestSuppression` -> `cropRelevantBeneficialSuppression`; `beneficialFieldFactor` is only the scouting helper (`field-work.ts` 789).
- Fix: name both symbols with their actual callers.
- Positive regression: the doc's settlement claim resolves to a symbol on the `fieldPestQuality` call path.
- Negative regression: a doc naming a helper with no settlement caller fails the lat link audit.

## LB-04 - Inclusive window and year-boundary clamp

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts` (78-87, 187).
- Why: `untilDay = day + 30` with `day <= untilDay` gives 31 active days; the `min(365, ...)` clamp shortens late-season releases.
- Fix: use `day + persistence - 1` or document the inclusive boundary and clamp in the tool result.
- Positive regression: release day 100 -> inactive on day 131.
- Negative regression: release day 350 -> never active in the next year.

## LB-05 - No expiry alert

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/observe-alerts.ts` (3447 field block; no beneficial alert).
- Why: expiry is only visible by re-scouting; `daysRemaining: 0` is ambiguous.
- Fix: alert at <= 3 days remaining and on expiry; publish `untilDay - day + 1` while active.
- Positive regression: one day remaining -> alert with `release_beneficials` as the enabling tool.
- Negative regression: no releases -> no alert.
