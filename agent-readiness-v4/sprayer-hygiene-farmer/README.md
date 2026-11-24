# The sprayer-hygiene farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a chemical-handling steward whose edge is clean equipment — registering sprayers, cleaning changeovers, disposing rinsate legally, notifying pollinators, and keeping every application inside its label. In scope: all eight stages in prompt §3 (orientation, registration/loads, changeover, rinsate, pollinators/storage, label gates, standing, profit) and the four-phase/365-day public tool surface. Pest-threshold strategy, beneficials, fertility, marketing, livestock, home life and succession remain out of scope except where a hygiene decision changes them.

## Method

- Read all seven prompt files in this batch in full, then the v3 `README.md` and `findings-and-fixes.md` for this scenario, plus v3 stage docs as needed.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2/Final, V3 scenario sweep, V3 findings remediation, persona sections) to learn which v3 findings were fixed after v3. v1/v2 had **no folder** for this scenario; v3 findings were the baseline.
- **Every v3 finding was re-derived against CURRENT source** by opening the cited `src/...` files and confirming symbols/lines (or their absence). Post-v3 fixes were confirmed directly: spray residue now survives work-order settlement, both override aliases are accepted, standard label checks now block, and `fungicide-blight` is in `PRODUCT_MODE`.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** Where the v3 status rested on a probe, this audit relies on current source plus the CHANGELOG/lat.md fix record; no probe result is fabricated. Cheap Bun probes were unnecessary because the decisive facts are structural (call sites, aliases, gating branches) and directly verifiable in source.

## Fresh bottom line

The flagship mechanic is repaired: **residue is now written at spray completion** (`recordSprayResidue` at `src/farmbench/engine/crop-operations.ts:899`, with `sprayerMachineId` threaded through booking at `src/farmbench/tools/registry-work-orders.ts:933-943,1157-1159` and read at settlement at `crop-operations.ts:893-895`), so uncleaned-changeover detection can finally engage in normal play — **F-01 FIXED**. The override alias split is closed (`:937-938` accepts both `uncleanOverride` and `unclean_override`) — **F-02 FIXED**. Standard label checks now genuinely block on legal-mirror cuts via `checkStandardSprayBlocks` (`src/farmbench/tools/work-order-label-checks.ts:382`; `registry-work-orders.ts:1100-1121` returns `LABEL_VIOLATION`) and the four missing legal-context fields are threaded through (`:865-881`) — **F-04 FIXED**. Per-mode resistance now reaches settlement through `fieldMoaResistance` (`src/farmbench/engine/agronomy.ts:215-241`, used at `:872`) — **F-05 partially FIXED**, though the `sprayThresholdBlock` gate still uses raw spray count (`src/farmbench/tools/registry/field-work.ts:82,141-142`). `fungicide-blight` is now in `PRODUCT_MODE` (`sprayer-hygiene.ts:22`) — **F-09 FIXED**. Published profitability flags are now verified bidirectionally against recomputed profit (`scripts/check-reference-year.ts:13,40-55`): the reference is 2/3 profitable — seed 1 −478,835¢ `profitable:false`, seeds 2–3 +945,707/+1,469,650¢ `true` (`docs/reference/scripted-year-baseline.json:14-44`). **F-10 PARTIAL** — seed 1 remains unprofitable and no hygiene-specific band or NAV bucket exists.

Still open: pollinator notices and storage-efficacy decay remain display-only (F-03), contamination stays field-keyed and survives cleanout (F-07), the seam has no enabling hints (F-08), the `rateLPerAc` alias is still ignored (F-06), hygiene has no community-standing effect (F-11), and the threshold/resistance gate remains count-based (F-05 residual).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | FIXED | Residue now written at spray completion; changeover gate can engage. |
| F-02 | High | FIXED | Both `uncleanOverride` and `unclean_override` accepted. |
| F-03 | High | still-open | Pollinator notice and storage-efficacy decay remain display-only. |
| F-04 | High | FIXED | Standard label checks now block; legal context fields supplied. |
| F-05 | High | still-open (partial) | Per-mode resistance reaches settlement; booking gate still count-based. |
| F-06 | Medium | still-open (partial) | `rate_l_ac` accepted; `rateLPerAc` alias ignored; catalog/label rate conflict remains. |
| F-07 | Medium | still-open | Contamination field-keyed and survives cleanout. |
| F-08 | Medium | still-open | Seam created only by `register`; no enabling hints, arbitrary ids. |
| F-09 | Medium | FIXED | `fungicide-blight` added to `PRODUCT_MODE`. |
| F-10 | High | PARTIAL | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no hygiene band/NAV credit. |
| F-11 | Medium | still-open | Hygiene/notice actions have no community-standing effect. |
| F-12 | Medium | FIXED | `manage_sprayer clean` no longer throws in `snapshot()`. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Sprayer/load/residue visibility and alerts |
| [stage-2-registration-and-loads.md](stage-2-registration-and-loads.md) | Registration, inventory, mode-of-action classes |
| [stage-3-changeover.md](stage-3-changeover.md) | Changeover detection, priced cleanout, gate, overrides, contamination |
| [stage-4-rinsate.md](stage-4-rinsate.md) | Legal/illegal rinsate, costs, seeded detection |
| [stage-5-pollinators-and-storage.md](stage-5-pollinators-and-storage.md) | Beekeeper notices and storage expiry |
| [stage-6-label-gates.md](stage-6-label-gates.md) | Rate/crop/stage/buffer/wind/REI/resistance gates |
| [stage-7-standing.md](stage-7-standing.md) | Drift complaints and neighbour standing |
| [stage-8-profit.md](stage-8-profit.md) | Fixed-seed economics, published flags and the seed-1 gap |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact fixes, closed v3 items |

## Severity legend

- **Critical** — the persona's documented core mechanic cannot engage through the public dispatcher.
- **High** — a core action is ineffective, mis-signalled, or cannot make the strategy viable.
- **Medium** — degraded information, recoverability, or comparability; a workaround may exist.
- **FIXED / still-open** — v3 status re-derived against current source; "partial/residual" noted where wiring landed but a gap remains. All status claims are source-verified; runtime not re-probed in v4.
