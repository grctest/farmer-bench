# Findings and fixes — moisture, shrink and drying

Evidence tags: S = source-verified, R = runtime-probed, A = committed-artifact.

## Active findings (all Low)

### F14-01b — `moistureDiscountCents` is preview-only [S]
`engine/harvest.ts:193-218` has callers only at `harvest.ts:702`, `observe-views.ts:645,670` and `logistics.ts:1759,1983`; no settlement caller. Cash dockage is `buyer.moistureDiscountCentsPerPoint` (`elevator.ts:495,604`). Fix: rename the observed field `previewMoistureDockageCents` and add the disclosure to `lat.md/enterprise-economics.md`. (Prior High downgraded: the tool surface now discloses this at `observability.ts:1776-1777`.)

### F14-02b — `drydownMoisture` is a projection only [S]
`harvest.ts:148-169` is consumed at `:707` and published as `projectedMoisturePct` (`observe-views.ts:671`); no settlement use. Fix: pair it with the settlement-based dockage field so the agent sees payable vs projected.

### F14-03 — stale symbol citation [S]
`grainGradeAfterDrying` is defined at `engine/crop-quality.ts:1837`; `drying.ts:10` only imports it and calls at `:476,1294`. Fix: cite `crop-quality.ts#grainGradeAfterDrying` in prompts/docs.

### F14-04 — seller price arg advertised then rejected [S]
`tools/input-schema-fallbacks.json` lists `priceCents` for `sell_spot`; `markets-tool-sell-spot.ts:187-199` refuses it with `CALLER_PRICING_IGNORED`. Fix: remove the key or mark it always-ignored.

## Resolved / now-fixed
- **F14-01 (was High, hidden advisory helper): RESOLVED BY DISCLOSURE** — `observability.ts:1776-1777` explicitly labels it preview-only; `observe-views.ts:670-671` frames both moisture fields as previews. [S]
- **"Notice-only shrink/drying fee" suspicion: FALSE** — `elevator.ts:185,227,604` → `markets-tool-sell-spot.ts:453-467`, `community.ts:553-564`, `logistics.ts:1531,1541`, `markets.ts:838-910` post cash and ledger. [S]
- **Drying regrades a sellable lot and changes price** — `crop-quality.ts:1837`, `storage.ts:717,915,1538`. [S]
- **Caller prices rejected / engine quote authoritative** — `markets-tool-sell-spot.ts:187-199`, `markets.ts:838`. [S]

## Evidence boundary
No fresh 365-day `--seed 1` probe; published reference lens uses seed 3 (`deltaCents: 33482, pass: true`). Helper-level inspection is direct source read.
