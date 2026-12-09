# Test weight and protein - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/16-test-weight-protein-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - lots store test weight, quality grade and specialty identity, and the dashboard can sample a lot, sell it and sign a specialty contract through generic forms, but no screen shows the sample, the band ladder, a segregation warning or the premium applied at settlement.

## What the prompt asks for

- Quality visible at harvest: test weight, protein and the band each lands in.
- The price ladder per band, so one more tenth of a percent has a visible value.
- Nitrogen as a lever that raises protein but costs money and carries risk; the target is a band, not a maximum.
- Segregation rewarded: a high-protein lot should not be blended away.
- Malting and specialty contracts made legible: requirements, premium, tolerance and rejection rules.
- One honest sample: one lab result, one unit, one timestamp.
- A Quality card, band ladder, segregation panel, nitrogen planner link, malting contract offer and quality history.
- Blending value loss shown before confirmation; contract shortfall penalties shown before delivery.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Harvest sample card (test weight, protein, band) | no | no | no | `TurnContext.inventory` aggregates away test weight and grade (`sessions/observation.ts#buildTurnContext`). |
| Band ladder with price effect | no | no | no | No component displays quality bands or premiums. |
| Nitrogen planning with marginal value | no | partial | no | Nitrogen guidance tools exist (`get_corn_mrtn_n_rate_band`, `get_soybean_nitrogen_guidance` in `tools/registry/observe.ts`; `get_malting_n_guidance`, `get_nitrogen_guidance` in `observability.ts`) as generic reads. |
| Segregation warning before blending | no | no | no | No bin/lot routing view. |
| Malting/specialty contract offer with requirements | no | partial | no | `sign_specialty_contract` / `get_specialty_terms` are generic forms (`tools/registry/markets-specialty.ts`). |
| Sell by band with preview | partial | partial | partial | Generic sale chores/forms; `PreviewResults` is envelope-level. |
| Settlement ticket with band applied | no | partial | no | No ticket projection. |
| Quality history | no | no | no | `RecordsDialog` shows ids only. |

## Gaps

- Test weight, protein and band are not in the client projection; inventory rows show product, quantity and value only.
- There is no band ladder table, so the premium/discount of the next band is invisible.
- Segregation is impossible to manage: bins and lots are not linked in a view, and the value lost by blending is never computed.
- Specialty contract terms (protein range, test weight, moisture, damage, premium, delivery window, tolerance, penalty) are buried in a form schema and tool text.
- The nitrogen read is a raw number band with no "one more split" cost or chance of crossing a band.
- The settlement ticket does not show which band was applied, so the player cannot verify the premium.
- A disputed sample has no retest flow, and there is no single authoritative sample display.

## Proposed UX

- **Quality card** on the harvest banner and lot detail: test weight with its threshold, protein with its band, a two-row band ladder with the player's marker, and the price at each band.
- **Band ladder** tab in `MarketDeskDialog`: feed, food, malting (or crop-specific) bands with requirements and premium/discount; the player's current lot highlighted.
- **Malting contract offer** card: requirements, premium, delivery window, tolerance and penalty, summarized in plain bullets before the legal-style text, with `Sign` / `Decline`.
- **Segregation panel** in Holdings: bins and lots with their band, a "keep separate" warning when two lots would blend, and the value lost if blended.
- **Nitrogen planner link** on the crop card: target band, current expected protein, one-more-split cost and marginal value if it crosses a band, phrased as an estimate.
- **Sell preview**: both quality values, the band hit, premium/discount and the gap to the next band ("0.4% more protein would pay +$0.40/bu").
- **Quality history** tab: samples, bands and realized prices by crop and year.
- Empty state: "No samples yet. Harvest a crop or sample a stored lot."

Primary flow: harvest → Quality card → see band and next band → segregate into bins → sample → ladder → choose buyer or sign malting contract → sale preview with band → ticket with band applied.

## Data and server needs

- Project per-lot `testWeight`, `proteinPct` (or the storage-quality field that carries it), `qualityGrade`, `grade`, `specialtyIdentity` and sample timestamp into `TurnContext.inventory`.
- Add a `QualityBandsView` from the catalog: crop, band name, requirements, premium/discount cents per unit.
- Project specialty contract terms in structured form (not only JSON schema).
- Extend `PreviewResult` for sales with `band`, `bandPremiumCentsPerUnit`, `netCents`, and for contracts with `tolerance` and `penaltyCents`.
- Add segregation state: lot-to-bin links and a blend-impact computation (or a server endpoint that returns value lost).
- Keep nitrogen response and band tables server-side; the UI shows estimates with their uncertainty.

## Accessibility

- Bands are named and numbered; colour is secondary.
- Protein and test weight always show units (%, lb/bu) and the sample date.
- The ladder is a table with headers, not a graphic only.
- Malting contracts are summarized in a plain list before the legal-style text.
- Reduced motion disables marker slides.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The harvest sample shows test weight, protein, band and sample time.
- [ ] The band ladder shows the price effect of each band.
- [ ] Segregation warns about value lost to blending before it happens.
- [ ] A malting contract shows its requirements and penalties before signing.
- [ ] The settlement ticket applies the same band the player saw.
- [ ] The same seed produces the same samples, bands and settlements.

## Core dependencies (out of scope)

- The nitrogen-to-protein response and whether that protein reaches the harvested lot and the grade.
- The malting quality rule and whether its premium reaches settlement.
- Yield and quality interplay, plus the band tables and buyer requirements.
