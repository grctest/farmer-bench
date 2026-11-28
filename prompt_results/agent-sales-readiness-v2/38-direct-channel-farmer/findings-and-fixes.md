# Findings and fixes — the direct channel farmer (re-run)

Severity is relative to the direct-premium lens. Evidence labels: **source-verified** (definition + live-caller chain), **runtime-probed** (observed seed-1 dispatcher result), **committed-artifact** (`scripted-year-baseline.json` / `scripted.ts`). The prior EIO probe block is resolved; the suspected dead helper seams are resolved.

## Ranked findings (3 open)

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | No seed-1 artifact proves premium-net-of-labour settlement | committed-artifact: 12 scenarios, none direct; `scripted.ts` has no `sell_direct` |
| F-02 | LOW | `CERTIFICATION_REQUIRED` omits `enablingTool` | source-verified: `market-channels.ts:439-446` vs `:730-744` |
| F-03 | LOW | All direct-channel catalog rows are estimate/low provenance | runtime-probed: `get_market_channels` at seed 1; `markets.json:54-163` |

## Detailed fixes

### F-01 (MEDIUM) — No reference-year direct evidence
Add `direct_channel_sale` to `SALES_MECHANIC_SPECS` (`src/farmbench/runner/scripted.ts`): sell into `direct_csa`, assert `cash` delta = gross − `directLabourCostCents`, assert `CAPACITY_EXCEEDED` on an over-capacity retry and `CERTIFICATION_REQUIRED` on an uncertified `food_hub` attempt; add the scenario to the baseline generator and `scripted-year-baseline.json`.

### F-02 (LOW) — Certification rejection lacks enabling tool
At `market-channels.ts:442-445` add `enablingTool: 'apply_certification'` and `certificationId` so the agent can act on the rejection without reading the catalog separately.

### F-03 (LOW) — Provisional channel economics
`markets.json` publishes every direct premium/capacity/labour band as `estimate/low`. Calibrate against a documented source and upgrade `provenance`, or disclose the uncertainty in the tool description.

## Resolved since the prior sweep

- **Prior F-04 (INFO, "runtime probe blocked") — RESOLVED, runtime-probed.** Seed-1 play calls succeeded: `get_market_channels` returned all seven channels with premiums/capacity/gates/provenance; `get_market_standing` returned `OK`; an over-capacity/no-inventory `sell_direct` returned `INSUFFICIENT_INVENTORY` with no cash posted.
- **"directPremiumPct / directStandingDelta advisory-only" suspicion — RESOLVED, source-verified.** Live callers at `direct-channels.ts:110`, `market-channels.ts:928,1001`; capacity at `:715`; labour post at `:973-997`.
- **"catalog rows not loaded" suspicion — RESOLVED, runtime-probed** (`get_market_channels` enumerates the JSON channels).

Back to [README](README.md)
