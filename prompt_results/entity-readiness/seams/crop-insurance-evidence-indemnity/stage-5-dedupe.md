# Stage 5 - Dedupe

Verdict: **not functional as specified**.

The prompt requires prevented-planting and crop-loss claims to share one
per-event key. They do not: prevented planting uses `pp_claim`/`pp_paid`
markers, while the crop-loss indemnity uses the policy `settledYear` stamp.

## Evidence matrix

| Item | Value |
| --- | --- |
| PP claim key | `preventedPlantingClaimKey` `src/farmbench/engine/insurance-engine.ts:438` (`pp_claim:<policy>:<event>:<year>`) |
| PP paid marker | `preventedPlantingPaidKey` `insurance-engine.ts:425` (`pp_paid:<dedupe>`), consumed in `settleDuePreventedPlanting` `:447` |
| PP filing guard | `insurance.ts:697-706` rejects `ALREADY_FILED` on an existing item id or a consumed claim key |
| Crop-loss authority | `policy.settledYear`/`settledCents` (`insurance-night.ts:149`, `:340-344`) |
| Cross-path link | none found: the PP path does not read or write `settledYear`, and the crop-loss path does not read `pp_claim`/`pp_paid` |
| Evidence class | source-verified |

## Trace

- Within prevented planting, multi-day events are deduped: `preventedPlantingDedupeKey`
  strips the filing day (`insurance-engine.ts:398-414`), the in-pass set stops
  same-tick duplicates, and the persisted `pp_paid` marker stops later ticks
  (`:460-493`).
- Across paths there is no shared key. A partially planted policy can file a
  prevented-planting claim for unplanted acres and also receive a day-365
  shortfall indemnity: the PP payout does not stamp the policy, and the
  indemnity uses total planted acres including acres already compensated by PP.
- This is recorded as CIE-04 (High). Economic impact depends on the opening
  scenario's insured/planted acre split; not re-probed.
