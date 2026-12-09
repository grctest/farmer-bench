# Animal welfare premium - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/24-welfare-premium-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Every herd observation already carries a welfare score, band, multiplier and eligibility flag, and care/sale tools exist, but no screen shows the score, the 50/65 thresholds or the premium line.

## What the prompt asks for

- A welfare card with the score, band label, trend, threshold markers at 50 and 65, and the top three factors helping or hurting.
- A per-herd welfare meter with a chip for animals below the minimum standard.
- A care drawer where each action shows cost, expected score gain and cooldown.
- A sale preview with base price, welfare multiplier or penalty, processor acceptance odds and net.
- A processor card with a minimum-standard stamp and which lots would be rejected today.
- Warnings when near a threshold, below the minimum standard or facing rejection.
- Receipt lines `welfare premium +X` or `welfare penalty -X`, plus journal and inbox notes.
- A cause statement when welfare drops ("crowding + dirty pen") with one recommended action.
- An AI cockpit view of care decisions, score changes and the premium or penalty applied.
- A welfare history and certification interplay later.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Welfare card with score, band, thresholds, factors | no | no | no | `TurnContext.herds` is raw and includes `welfare: { score, band, premiumMultiplier, eligible }` (`src/farmbench/engine/observe.ts:1070`), but `buildFarmView`/`HoldingsCard.animalRows` show species and head only |
| Per-herd meter and minimum chip | no | no | no | Same unrendered fields; no herd detail card in Guided beyond `SelectedEntity` species/head |
| Care drawer with cost, gain, cooldown | partial | partial | no | `Treat a herd`, `Feed`, `Water` Guided actions call `manage_livestock` (`action-catalog.ts`); no expected score gain or cooldown shown |
| Sale preview with welfare line and acceptance | no | partial | no | `Sell livestock` submits `manage_livestock` with `action: sell`; `PreviewResults` shows generic details only |
| Processor card and rejection list | no | no | no | No processor card; `get_processor_queue` is a specialist tool |
| Receipt premium/penalty line | no | no | no | Inbox text blob only (`manager.ts` `describeData`); no structured welfare line |
| Cause statement on a drop | no | no | no | Not surfaced; per-herd care-due data exists in `observe.ts:1348` but is not projected |
| AI care-versus-sale comparison | no | no | partial | `AIScreen.tsx` logs and `/runs` transcript tool names only |

## Gaps

- The welfare numbers are already client-side in `context.herds`; the gap is rendering in `src/_astro/src/components/game/*`.
- Care actions in the Guided catalog do not show the expected score change; `ActionDialog` has no before/after meter.
- No processor acceptance view exists, so a below-minimum animal is discovered only through a tool error.
- The receipt is prose in the inbox; there is no welfare line item or link to the herd.
- `get_welfare_report` output is only visible as a generic tool result in Manual.

## Proposed UX

- **Welfare card** (Guided Farm, right column): large score, band label, trend arrow, a horizontal meter with labelled markers `50 penalty` and `65 premium`, and two short lists: `Helping: clean pen, good feed` / `Hurting: crowding`.
- **Herd welfare row** (Holdings > Animals): one row per herd with `Dairy H-2 · 58 · Standard`, a bar and a `below minimum` chip when `eligible` is false.
- **Care drawer** (from a herd row): rows for Bedding, Feed, Water, Vet visit with `Cost $120 · +3 score · next in 2 days`.
- **Sale preview**: base price, `Welfare 58 -> x1.00` or `Welfare 46 -> -8%`, acceptance odds and net; a warning band when below the minimum.
- **Processor card**: `Minimum standard 50` stamp and a list of lots that would be rejected today.
- **Receipt**: `Welfare premium +$84.00` or `Welfare penalty -$120.00` line, plus the new score and band.
- **Primary flow**: read card -> open herd -> care action with expected gain -> sell/deliver -> preview premium and acceptance -> confirm -> receipt and updated card.

## Data and server needs

- Project herd `welfare` (and care-due factors) into a first-class `welfare` slice or into enriched `herds` entries in `buildTurnContext` (`src/_elysia/app/src/sessions/observation.ts`); the raw fields already exist in `observe.ts`.
- Expose `get_welfare_report` as structured data (score, band, factors, premium multiplier) instead of a text result.
- Add processor acceptance (minimum standard, accepted/rejected lot ids) to the context or preview.
- Include the welfare multiplier and premium cents in the sale quote/preview payload and in `InboxEntryView.details` so the receipt can render it.
- Redaction: keep the scoring weights and thresholds internal; show the band and applied multiplier.

## Accessibility

- Bands use text and threshold markers, not red/green alone; the meter has a numeric label and a plain-language band name.
- Money premiums show with the base price so the multiplier is understandable.
- Keyboard path: herd card -> Welfare -> Care -> action -> confirm.
- Reduced motion disables mood animations; mood is also stated in text.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A player can see the welfare score, the 65 and 50 thresholds and the current band in plain language.
- [ ] Care actions show cost and expected score change before the player commits.
- [ ] A sale in the premium or penalty band shows it on the preview and the receipt.
- [ ] An animal below the minimum standard cannot be delivered as normal, and the block explains why.
- [ ] Processor acceptance or rejection is shown before the load is sent.
- [ ] The score's top positive and negative factors are always inspectable.

## Core dependencies (out of scope)

- Welfare scoring weights, the exact thresholds, premium and penalty multipliers and minimum-standard rules are engine calibration.
- Care-action costs and effects are livestock-system rules.
- Processor acceptance policy comes from the processing system.
