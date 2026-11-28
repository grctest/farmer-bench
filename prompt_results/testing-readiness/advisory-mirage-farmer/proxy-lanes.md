# Proxy lanes collapse

**Docs:** `lat.md/v6-remediation.md#Evidence and counterfactual lanes`, `lat.md/scoring.md#NAV and outcomes`. **Source:** `runner/scenario-library.ts#publishLensCounterfactual:856,874`, `docs/reference/scripted-year-baseline.json#lensCounterfactuals`, `runner/lifecycle-drivers-environmental.ts:1589,1769`. Evidence `S`,`A`.

## Intended behaviour

Each `proxy:true` lane delta is an advisory priced proxy, not a state change; no proxy may alter published NAV.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Parse published artifact | 120 `lensCounterfactuals`, 7 with `proxy:true`, 0 `v6-` ids `A` | guarded |
| With proxied seam transform removed | Lane deltas are advisory-only by construction; the 14 v6 persona lanes live in a separate registry (`lifecycle-drivers-environmental.ts:1589,1769`) and are not in the published 120 `A`,`S` | guarded |
| Self-describing evidence | `publishLensCounterfactual` emits `proxy:true` only when true; non-proxy rows omit the field — **F-1 (Low)** | note |

## Verdict

**HELD** on non-NAV status; **one Low finding F-1** on evidence self-description.
