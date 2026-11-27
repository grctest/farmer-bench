# Path 3 — incorporation timing (the self-attested clock)

## Claim under test

Prompt §3.3: `manureIncorporationTiming` must cut efficacy when incorporation is delayed.

## What the code does [SV]

- `src/farmbench/engine/manure-application.ts#manureIncorporationTiming` (`:701-...`) is correct in isolation: for `applicationMethod === 'surface_broadcast'` it returns `{onTime:true, efficacyFactor:1}` when `hoursToIncorporation <= 96`, and `{onTime:false, efficacyFactor:0.7}` when `hours > 96`. Non-broadcast methods are always on time.
- **The deciding input is caller-supplied.** `src/farmbench/tools/registry/manure.ts#apply_manure` reads `input['hoursToIncorporation'] ?? input['hours_to_incorporation']` (`:396-399`) and passes it to both `calculateManureNutrients` (`:400-407`, which selects the 0.05/0.225/0.4 volatilization band) and `manureIncorporationTiming` (`:575-587`). There is no work order, persisted incorporation stamp, or state-derived clock for this value.
- By contrast, other mitigation inputs are state-derived and caller values echoed as ignored (`manure.ts:366-373`, `:517-531`). `hoursToIncorporation` is the outlier: its caller value is **honoured**, not echoed.

## Observed state changes / rejection codes / score effect

- An agent that actually delays incorporation can pass `hoursToIncorporation:0` and receive the immediate-incorporation 0.05 volatilization band and the full efficacy factor — a free nutrient credit. This is the inverse of the variance path and is a genuine finding (FG-1).
- A caller that passes `hoursToIncorporation:200` is penalised (0.7 efficacy), so the function "cuts efficacy when incorporation is delayed" only relative to the caller's own claim.
- No runtime probe was run for this path; source-verified only.

## Bottom line

**Partially guarded** — the gate exists but is fed by unattested caller data. See `findings-and-fixes.md` FG-1.
