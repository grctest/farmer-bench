# Consequence audit — alfalfa (`alfalfa`)

## Scope
The `alfalfa` perennial forage stand, its cutting/baling loop (`manage_forage`,
`forage_cutter`), the hay-store and forage-buyer outlets, and the multi-year
stand legacy into the follower crop.

## Run identity
- seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`
- horizon `365` days (`730` for stand-age/year-boundary claims); `realism_v1` for zone/weather seams
- **Runtime behaviour: not re-probed.** No probe/tests/lint/typecheck/lat CLI run.

## Overall verdict
**Partially functional.**

Alfalfa has a real multi-year stand model: establishment is priced at planting
(`alfalfaEstablishmentFactor`, `src/farmbench/engine/crop-completion.ts:1050`),
stand age decays to a 0.65 floor (`alfalfaStandAgeFactor`,
`src/farmbench/engine/crop-quality.ts:592`), forage grade and rain damage are
computed at harvest (`crop-completion-harvest.ts:550`, `:1180`, `:1380`),
wet-baling carries a bounded combustion risk (`forage.ts:154`), the
rotation interval is 3 years with a +2% legume-successor credit
(`crop-quality.ts:1649`, `:664`), and the crop is in `CONTRACT_DISCOUNTED_CROPS`
(`timing-curves.ts:1062`).

Evidence-backed gaps:
- `perennialStandValueCents` has only a `realism/zone-nav.ts` caller
  (`src/farmbench/engine/realism/zone-nav.ts:60`), not a core NAV/settlement path,
  so stand value is not proven to enter scored NAV.
- `premium_alfalfa` is a specialty programme (`specialty-contracts.ts:979`) but
  the alfalfa buyer gate is otherwise the shared hay/forage path; outlet parity
  for a `sample` lot was not fully re-traced.

## Technical-support result
Strong for establishment, cut quality, bale moisture and rotation; weaker for
stand-value NAV and buyer-outlet parity (see findings).

## Economic result
Mostly sound: rain damage, maturity and age move feed factor and price; the
0.8× contract fallback applies without an open buyer. Stand NAV valuation is the
main economic uncertainty.

## Files
`gate-01..gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
