# Stage 13: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only; no fixed-seed 365-day run executed).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Acquisition | 2,400,000¢ cash or 54,000¢/month lease, seven-day lead (stage 2). |
| Kit | 60,000¢ `lime_spreader_kit`, 400 kg weight (stage 3). |
| Lime | Per-ton soil-amendment price at `order_input`; inventory value moved to `fertilizer` at completion (stage 10). |
| Diesel | Delivered price from the published formula (stage 6). |
| Service / repair / lay-up | 2% + 12,000¢ per service; repair quote; 8,500¢/winter (stages 7-9). |
| Benefit channel | `applyLime` pH movement → `phQualityFactor` and the staleness yield factor; avoided lime-staleness drag. |
| Persistence | `field.soil.ph` and `field.lime` persist across ticks, phases and years; machine condition/hours persist. |
| Invariants | `assertStateInvariants` on post-invoke state; batch rollback. |
| Evidence class | source-verified paths only; **no runtime or economic evidence**. |

## Source-derived decision identity (no numbers asserted)

The pass is worth `(phQualityFactor(after) − phQualityFactor(before)) × crop
value per acre × acres` plus the staleness-drag change, minus lime cost
(`tonsPerAcre × acres × ¢/t`), diesel, wear/service amortisation and the kit and
capital or lease cost. The source supplies every factor; only a seeded run
supplies the pH, prices, weather and field areas that turn it into a number.

## Assessment

The mechanics persist and are repeatable in source, but the brief requires a
fixed-seed year reconciliation and a second season. Neither was executed (no
suite, no probe, no provider). Reference or single-seed profitability is
explicitly not accepted as proof, so economic viability is **not established**.
Technical support is established stage by stage in documents 1-12.

## Gaps

- Needs a fixed-seed run with recorded identity to price lime against the pH and
  sufficiency gain actually booked.
- Needs a second season to prove pH, lime staleness, condition, hours and
  service memory survive the year boundary in practice.
