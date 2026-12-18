# Stage 3 - Nectar desiccation

Re-audit, static only: no runtime probe. **source-verified**.

## What works

- `src/farmbench/engine/apiary-quality.ts#droughtDesiccationFactor` (lines
  147-150) is bounded: `max(0, 1 - 1.25 * min(1, severity))`.
  `forageIndex` (lines 449-499) multiplies it into the temperature, wind,
  rain, frost, bloom and smoke product.
- The colony tick passes a drought severity into `forageIndex`
  (`src/farmbench/engine/bees.ts#createApiarySystem`, lines 1281-1289) and the
  same severity gates `forageDearth` (lines 1273-1280), whose health debit runs
  after the grace window (lines 1328-1338).
- The effect is consequential: an active drought event (0.8) drives the
  desiccation factor to 0, so nectar flow and honey gain are zero; a drought
  regime (0.6) leaves a 0.25 multiplier; a 14+ day dry streak ramps to 0.7.
- Pollination-contract settlement also consumes the drought severity through
  `forageIndex` (`bees.ts`, lines 1766-1787).

## Gaps

- **The apiary's drought severity is a local ladder** (M1/F34-02, still
  present): `bees.ts`, lines 1111-1121, uses
  `isEventActive('drought') ? 0.8 : regime drought ? 0.6 : dryStreak...`
  instead of `droughtSeverityForState` (`water-rights.ts`, lines 393-402) or
  the regime severity.
- **The published severity disagrees with the applied one** (new, N5):
  `get_apiary_quality` (`foundation.ts`, lines 789-790, 885) and the
  observation apiary block (`observe-views.ts`, lines 4328-4329, 4440) publish
  `droughtSeverityForState`, which is 0 for a regime-only drought, 0.4 for a
  low-severity drought event, 0.7 medium and 1.0 high
  (`events.ts#eventSeverityMagnitude`, lines 436-453), while the tick applies
  0.8 to every event and 0.6 to every regime. Both directions are wrong:
  regime drought reads 0 instead of 0.6, a low event reads 0.4 instead of 0.8,
  a high event reads 1.0 instead of 0.8.
- **Six `forageIndex` call sites disagree on inputs** (part of M1):

  | Site | Weather | Bloom basis | Drought basis |
  |---|---|---|---|
  | Colony tick (`bees.ts` 1281-1289) | run-day weather, no dome uplift | seam field or calendar | local ladder |
  | Contract settlement (`bees.ts` 1766-1774) | same | forced `true` | local ladder |
  | Observation apiary block (`observe-views.ts` 4429-4442) | observation weather, no dome uplift | wildflower calendar | shared severity, only when active |
  | `get_apiary_quality` (`foundation.ts` 831-838) | run-day weather, no dome uplift | wildflower calendar | shared severity, only when active; no smoke |
  | `manage_bees inspect` (`apiary-quality.ts` 1278-1290) | caller weather; the only caller passes `FarmState`, which has none, so 10/0/0/0 | field bloom | only if caller passes `droughtActive` (never) |
  | `manage_bees forage_report` (`registry-livestock-bees-actions.ts` 1605-1609) | run-day weather, no dome uplift | seam field or calendar | **none** |

- **`forage_report` omits drought entirely** (new, N1):
  `registry-livestock-bees-actions.ts`, lines 1605-1609, and the `manage_bees`
  schema has no drought field (`src/farmbench/tools/input-schema-fallbacks.json`),
  so the dedicated foraging tool reports full nectar in a drought the tick is
  pricing at zero.
- **`inspect` fabricates weather** (new, N2): `registry-livestock-bees.ts`,
  lines 177-190, calls `apiaryObservationProjection(entry, state)`.
  `apiaryProjectionContext` (`apiary-quality.ts`, lines 1169-1196) finds no
  `weather` on `FarmState` (`state/types.ts`, lines 377-541) and no
  `droughtActive`, so the projection's `forageIndex` is computed from
  `tMaxC: 10, tMinC: 0` defaults (lines 1278-1290). The `droughtActive` and
  `droughtSeverity` context fields have no production caller at all.
- **The drought dearth debit reverses sign with a strong bloom** (new, N3):
  `bees.ts`, line 1334, applies
  `FORAGE_DEARTH_HEALTH_PER_TICK * (1 - bloomMultiplier)`. Inside the bloom
  calendar a blooming field gives `bloomMultiplier` 1.25
  (`apiary-quality.ts#bloomBonusForField`, line 933; `bees.ts`, lines
  1268-1270) while a drought (>= 0.6) still forces `forageDearth` true (line
  1275), so the health term is +0.0625 per tick instead of a debit. The
  population loss on the next line still applies, but the health drain is
  cancelled and can push health above 100 until `updateColony` clamps it.

## Verdict

**Functional in settlement, incoherent in reads.** A drought really cuts
honey gain toward zero, but the agent is shown three different drought
numbers, the forage tool shows none, and the stress debit can change sign.
