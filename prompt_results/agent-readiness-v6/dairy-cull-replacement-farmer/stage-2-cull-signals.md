# Stage 2 — Cull signals (Fully functional)

Cull class, condition/weight value, dry-off timing, SCC and lateness are state-derived and caller labels can only worsen the quote.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `cullValueCents`, `defaultCullPriceCentsPerHead`, `DEFAULT_CULL_WEIGHT_KG` (`engine/livestock-breeding.ts`); `cullClassForHerd` (`engine/livestock-cohorts.ts`); `cullPriceCurve` (`engine/livestock-ration.ts`) |
| Executed | Pass | source-verified | `cullQuoteForHerd` (`tools/livestock/registry-livestock.ts`) uses state-derived assessment |
| Effective | Pass | source-verified | `shouldDryOff` (`dairy-operations.ts:539`) feeds timing; quote-to-settlement parity via shared curve |

## Trace

`cullQuoteForHerd` derives class/value from herd state; caller class/lateness are conservative (can downgrade, not upgrade). No caller-controlled upgrade found in current source.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Cull value state-derived | source-verified | `livestock-breeding.ts#cullValueCents`, `livestock-cohorts.ts#cullClassForHerd` |

No open finding. No runtime probe.
