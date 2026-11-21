# Beneficial-insects farmer — scenario-readiness audit (v3)

## Scope

Audit whether the narrow **biological-control releaser** tech tree works end-to-end through the public tool surface over one seeded 365-day season. The lens is the purchase-and-persist path: buy beneficial releases matched to named pest guilds, time them inside their persistence windows, and skip the sprays they replace. Out of scope: sprayer calibration, fertility, irrigation, marketing, livestock, and the farmer's home life except where a release decision directly changes them.

This is a fresh v3 re-derivation from **current code and seed-1 dispatcher probes**. No v1/v2 folder exists for this scenario; the sibling `agent-readiness-v3/ipm-scout-farmer` was consulted for format only, not for content.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md`, with special weight on `lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/tool-domains.md`, and `lat.md/tool-catalog.md`.
2. Adopted the persona and used fixed seed `1` through `createRun` → `createSession` → `invokeTool` (no live model provider). Probes covered tool exposure, opening-state cash/ledger mutation, field release records, cap behavior, field-wide vs per-guild factors, scout/status observability, no-release bit-identity, greenhouse gating, and three full 365-day seasons (no release / release day 30 / release day 330).
3. Traced all seven stages in the prompt's section 3 for exposed / reachable / functional behavior, then verified each against the current `src/` symbols named in section 4.

Because the workspace mount intermittently returned `EIO` under Bun's parallel module reads, runtime probes were executed against a byte-identical local snapshot of `src/`; every cited path and line was verified against the current workspace tree.

## FRESH bottom line

The biological-control loop is **live but only half-economical**. The `release_beneficials` tool is exposed, reachable, and genuinely functional: it charges cash, posts a balanced ledger entry, stores a capped dated field record, and returns a suppression number. Suppression is real at settlement inside the window (seed-1 probe: day-40 `pestQuality` 0.590 → 0.754 for a day-30 parasitic-wasp release, reverting to baseline after expiry) and runs without releases stay bit-identical. Two historically open gaps are now **FIXED in current code**: `greenhouseDiseaseFactor` reaches crop settlement (`src/farmbench/engine/agronomy.ts:823`) and the owner-only night path advances greenhouse climate (`src/farmbench/engine/labor-system.ts:585`, `src/farmbench/engine/labor-system.ts:551`).

What breaks the narrow strategy now: profiles and active releases are not visible through any public read tool; the settlement factor ignores each profile's target guild and applies only the strongest efficacy field-wide; the scout advisory still recommends spraying under an active release; expired release records permanently consume the six-slot cap; under-cover releases are unreachable on the canonical opening for lack of structure capital; and a full seed-1 year shows NAV falling by exactly the purchase price for both well-timed and mistimed releases. Beneficials are mechanically causal but not currently a profitable edge.

## Findings at a glance

| ID | Severity | Status | Summary |
| --- | --- | --- | --- |
| BIF-01 | High | NEW | `beneficialFieldFactor` is field-wide; `targetPestIds` only drive the display number, so specialist efficacy is misapplied and off-target damage suppressed. |
| BIF-02 | Medium | NEW | No tool publishes beneficial profiles or active-release/expiry state; `get_field_status` and `buildObservation` omit them. |
| BIF-03 | Medium | NEW | `scout_field` computes its spray recommendation with `beneficialFactor = 1`, so it can advise spraying away a live release. |
| BIF-04 | Medium | still-open | Seed-1 full-year NAV equals baseline minus purchase cost for both timings; no reward for timing, no punishment for mistiming. |
| BIF-05 | Medium | NEW | Six-record cap counts expired releases; no nightly purge, and spray clearing keeps expired records, so a field locks out after six releases. |
| BIF-06 | Medium | NEW | Under-cover beneficials gated behind a protected structure whose cheapest build exceeds opening cash. |
| BIF-07 | Low | NEW | `manage_greenhouse` fallback schema omits the `beneficialId` argument, so native callers cannot choose the species under cover. |
| BIF-08 | Info | FIXED | Greenhouse disease factor wired into settlement, owner-only night pass runs, neutrality holds, and the release tool settles real ledger/state. |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Profiles](stage-2-profiles.md)
- [Stage 3 — Release](stage-3-release.md)
- [Stage 4 — Suppression](stage-4-suppression.md)
- [Stage 5 — Neutrality](stage-5-neutrality.md)
- [Stage 6 — Spray interplay](stage-6-spray-interplay.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **High** — breaks the stated strategy's core mechanism or misrepresents its effect to the agent.
- **Medium** — the loop functions but a discoverability, economic, or lifecycle gap materially blocks competent play.
- **Low** — schema/UX polish; a reachable but awkward path.
- **Info / FIXED** — verified working, including items formerly recorded as open.
