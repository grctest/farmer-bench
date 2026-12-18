# Stage 8 — Beneficial and wildlife interaction

**Verdict: Partially functional.** `wildlifeFieldFactor` is a live trailing multiplier on field quality. The live beneficial path `cropRelevantBeneficialSuppression` is reachable but **inert on corn**, because taking the `min` over all pressured guilds lets an unrelated guild's neutral `1` cancel a rootworm-targeted release. The advisory `beneficialFieldFactor` shows a suppression the settlement path never applies.

## Complete trace

- **Public tool/action + schema.** `release_beneficials` (`field-work.ts#fieldWorkToolEntries`, order 1724, domain `field_work`); `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status` (`wildlife.ts#wildlifeToolEntries`); `get_field_status` shows active release views. `[S]`
- **Registration / availability.** Single registrations; `release_beneficials` is field-work domain, no hidden prerequisites beyond a crop with a targeted guild (`beneficialTargetsCrop`, `beneficials.ts:315–322` refuses before any charge). `[S]`
- **Handler.** `releaseBeneficials` (`beneficials.ts`) posts purchase and stores a capped, dated release record; input lot `beneficial:<id>` decremented when present. `[S]`
- **Engine mutation.** `agronomy.ts#fieldPestSuppression:844–862` → `cropRelevantBeneficialSuppression(field, cropId, clock, activePestIds)` (`beneficials.ts:331–353`); `wildlifeFieldFactor(field, clock, seed)` (`wildlife.ts:504`) as trailing multiplier. Both feed `fieldPestQuality` (`agronomy.ts:1715, 1742`). `[S]`
- **Scheduler / Night.** `isActiveBeneficialRelease` is year/day-windowed, so winter-killed records cannot block a second season; cap counts only active releases. `wildlifeFieldFactor` returns 1 when the optional field seam is absent. `[S]`
- **Persisted state / invariants.** `field.beneficials[]`, `field.wildlife`; `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`, `MIN_SUPPRESSION = 0.4`; ids from `uniqueBeneficialReleaseId`. `[S]`
- **Observation / alert.** `activeBeneficialReleaseView` publishes id/targets/days remaining/suppression; `wildlifeAlerts` raises a `crop_damage` alert with enabling tool; `beneficialFieldFactor` is the scouting helper (`field-work.ts:790`). `[S]`
- **Ledger / NAV.** Release cost posted once at purchase; no NAV bucket beyond cash/inventory. `[S]`
- **Exact source symbols.** `beneficials.ts#BENEFICIAL_PROFILES:21–54`, `#beneficialSuppression:356–379`, `#cropRelevantBeneficialSuppression:331–353`, `#beneficialFieldFactor:279–299`, `#activeBeneficialReleaseView:246–275`; `agronomy.ts:1715–1742`; `wildlife.ts#wildlifeFieldFactor:504`; `pests.ts#pestProfileIdsForPressure:627–661`. `[S]`

## Rootworm-specific defect (CRW-02)

`BENEFICIAL_PROFILES.parasitic_wasp.targetPestIds = ['corn_rootworm']` (efficacy 0.4) and `lacewing` also targets `corn_rootworm` (efficacy 0.3). `[S]`

At `agronomy.ts:1715–1741`, `activePestIds` is built from `pests.ts#pestProfileIdsForPressure` with the live pressure components. On corn, weeds are always > 0 (`waterhemp`), insects > 0 (`corn_rootworm`) and disease > 0 (`gray_leaf_spot` via baseline 0.05 / infection), producing at least two ids. `cropRelevantBeneficialSuppression` then does:

```
narrowed = activePestIds ∩ cropRelevantPestIds          // {waterhemp, corn_rootworm, gray_leaf_spot}
return narrowed.reduce((f, id) => Math.min(f, beneficialSuppression(field, id, clock)), 1)
```

For a wasp/lacewing release, `beneficialSuppression('corn_rootworm') = 0.6/0.7`, but the weed and disease ids return exactly `1` (no release targets them), so `Math.min` is `1`. The settlement multiplier is exactly 1 — **the paid release has zero effect on corn**. `[S]`

Meanwhile `activeBeneficialReleaseView` (`beneficials.ts:271`) uses `beneficialFieldFactor(field, clock, profile.targetPestIds[0])`, which for `parasitic_wasp` targets `corn_rootworm` and reports 0.6. The observation therefore advertises a suppression the settlement path does not apply — material agent friction. `[S]`

`beneficialFieldFactor` is correctly advisory (`field-work.ts:790`, used only for the scouting expected-loss read), while `cropRelevantBeneficialSuppression` is the live path; the defect is in the live path's `min`-over-all-guilds aggregation. `[S]`

`wildlifeFieldFactor` is live and correctly state-derived (`agronomy.ts:1742`); vertebrate pressure floor uses `economicThresholdPressure` (`wildlife.ts:328`). Pass. `[S]`

## Evidence matrix

| Gate | Evidence | Class | Result |
|---|---|---|---|
| Exposed `release_beneficials` | `field-work.ts:1724` | S | Pass |
| Reachable (crop gate, cash, cap) | `beneficials.ts#beneficialTargetsCrop`, `releaseBeneficials` | S | Pass |
| Executed — live path | `agronomy.ts:1715`; `beneficials.ts#cropRelevantBeneficialSuppression` | S | **Fail (CRW-02)** — min returns 1 |
| Effective — suppression | `fieldPestQuality#withBeneficials:1060–1061` | S | Fail for corn rootworm |
| Observation honesty | `activeBeneficialReleaseView:271` reports 0.6 | S | Partial — diverges from settlement |
| Wildlife live path | `wildlife.ts#wildlifeFieldFactor:504`; `agronomy.ts:1742` | S | Pass |
| Advisory helper labelled | `field-work.ts:790` | S | Pass |

## Regression scenarios

- **Positive:** a `parasitic_wasp` release on a rootworm-pressured corn field lowers `fieldPestQuality`'s pest multiplier to ≤ 0.6 and improves harvested yield; `activeBeneficialReleaseView` reports the same number.
- **Negative (current):** the same release leaves the settlement multiplier at exactly 1 while the view reports 0.6, proving the live/advisory divergence.
