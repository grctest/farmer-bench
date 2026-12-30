# 05 — Outcome

**Question:** does a fixed-seed year show a real feed, cash or loss delta, and
are forged moisture labels rejected?

**Verdict: real cash/feed delta and correct label derivation are observed; the
full-season evidence and a forage counterfactual are still missing.** The
seed-1 dispatcher probe produced a 10,537 kg hay lot, a 2 kg two-night spoilage
loss and a +7,000¢ cash sale. Forged `moisturePct` is silently ignored rather
than rejected, and the repo has no windrow/weather counterfactual lens.

## Fixed-seed dispatcher probe (seed `1`)

`probes/forage_loop_probe.ts` → `probes/forage_loop_result.json`.
The probe started from a seed-1 run, jumped the clock from day 1 to day 155
morning (a recorded probe-harness shortcut to reach a warm drying window), then
used only public tool calls.

| Event | Result |
|---|---|
| Pasture assignment | `F-001`, 40 ac, 1,500 kg/ha (24,281 kg standing) |
| Mow | day 162, 65 % moisture, quality 70, 1,528 kg/ha |
| Night cure | day 163 65 % → day 169 12 % ready; 1 rain hit; quality 61 |
| Bale | day 172, `FORAGE-L-FORAGE-0-171-0`, 10,537 kg hay, 7¢/kg (73,759¢ book) |
| Spoilage (2 nights) | 10,537 → 10,535 kg (1 kg/night barn floor) |
| Sale | 1,000 kg → 7,000¢ revenue; caller price 1¢/kg in `ignoredArgs` |
| Cash | 9,775,288¢ → 9,782,288¢ (+7,000¢) |
| Feed readout | `availableKg 9,535`, `coverDays 7,945.8` at 60 layers |
| Budget closure | target 2 head-days → no shortfall, `basis: "no livestock winter hay or silage demand"` |

The sale also synchronized the provenance lot to 9,535 kg and kept the ordinary
inventory row consistent (`statusAfterSale.lots[0].quantityKg = 9535`).
`forageAlerts` included the rain alert after baling (stale — see F9).

### Cash/feed meaning

- The sale path is a real cash delta and agrees with the state-derived 7¢/kg
  price; a caller price of 1¢/kg was ignored and echoed in `ignoredArgs`.
- The feed readout is real inventory-derived cover (`availableKg` and
  `coverDays`), but the starting flock (60 layers) consumes no winter
  hay/silage ration, so `manage_forage budget` cannot demonstrate a feed
  shortfall or an emergency purchase on seed 1 without first buying livestock.

## Forged label behavior

`probes/forged_label_probe.ts` → `probes/forged_label_result.json`:

| Forged arg | Code | Effect |
|---|---|---|
| `moisturePct: 12` | `OK` | Order proposed; no moisture stored; **no `ignoredArgs`** |
| `moisturePct: 12, qualityPct: 99` | `VALIDATION_ERROR` | `extra property`; `ignoredArgs: ["moisturePct"]` |
| `qualityPct: 99` | `VALIDATION_ERROR` | `extra property` |
| `moisture: 12` | `VALIDATION_ERROR` | `extra property`; `ignoredArgs: ["moisture"]` |
| `grade: "premium"` | `VALIDATION_ERROR` | `extra property`; `ignoredArgs: ["grade"]` |

So the **engine never accepts a caller moisture or quality label** — the
windrow's 65 % and the lot's 12 % come from seeded weather/state — but the
generic schema accepts the bare `moisturePct` spelling and the handler drops it
silently instead of echoing it as ignored or refusing it.

## Missing outcome evidence

1. **No full 365-day committed loop artifact.** The prompt asks for a full
   season through tool calls; a true seed-1 season must wait from January to
   the warm drying window (~day 160), which is expensive in this environment.
   The probe used a documented clock jump to day 155. There is no shipped
   seed-1 evidence artifact that runs cut → cure → bale → sell across the year.
2. **No forage counterfactual lens.** `COUNTERFACTUAL_LENSES` in
   `src/farmbench/runner/lifecycle-drivers-environmental.ts` (line 1627) has
   only the synthetic `58-forage-seed-byproduct-farmer` sale lens (lines
   1527-1537) with a `hay` lot; there is no forced-rain `hay_dry_cured` vs
   `hay_rained_on` pair over real cut/cure/bale Night ticks, so the
   feed/cash/combustion delta promised by
   `lat.md/environmental-systems.md#Environmental readiness integration` is
   unpublished.
3. **Alfalfa is not reachable in a fresh seed-1 year the normal way.** The
   starting field has no stand; the alfalfa planting window is Aug 10–Sep 10
   and the crop needs 1,000 GDD, so a seed-1 agent can only cut pasture/cover
   mix in the first year. The public `FORAGE_CROPS` map exposes `alfalfa`, but
   the in-year route to an alfalfa windrow is effectively closed.
4. **Winter cut is a trap.** The first pass (Jan cut) never dried below 56 %
   over 20 nights but `forageCutWindow` gave no thermal warning.

## Fixes

- Add a paired environmental lens (`hay_dry_cured` / `hay_rained_on`) using
  the real `manage_forage` mow/cure/bale chain under forced weather and
  publish NAV, cash, feed-cover and combustion deltas; regenerate the
  reference-year artifact.
- Create a seed-1 reference probe that either starts a field with a spring
  forage stand or raises the alfalfa window so an in-year alfalfa cut is
  reachable; alternatively expose a documented cover-mix/pasture route in the
  status read.
- Make `forageCutWindow` and `forageAlerts` use projected drying (temperature
  and humidity), not just precipitation, so a winter cut is warned against
  before the season is lost.
- Echo or reject `moisturePct` in the `manage_forage` handler so a forged label
  cannot be mistaken for accepted input.
