# Vertebrate-pest farmer — scenario-readiness audit (v3)

## Scope

One narrow strategy: a wildlife-damage manager whose edge is exclusion. The agent scouts deer, geese, crows, voles and rabbits, installs matched netting/exclusion/repellent/rodent controls, watches efficacy decay, and re-installs before stage-weighted damage compounds. The question is whether this vertebrate tech tree works end-to-end through the public tool surface over a 365-day season — not whether the whole farming life works.

Out of scope: insect/disease control, fertility, irrigation, marketing, livestock, home life and succession, except where a wildlife decision directly changes them.

## Method

- Read all non-test `lat.md/*.md` design docs plus root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Focus docs: `lat.md/precision-agronomy#Vertebrate pests`, `lat.md/crops#Yield and harvest`, `lat.md/community-welfare#Community standing`, `lat.md/finance#Ledger`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/tools`, `lat.md/scheduler`, `lat.md/simulation`, `lat.md/state-seams`.
- This is prompt 62 (new range 27-91): no v1/v2 folder exists for this scenario, so every finding below is NEW and derived from current code, not copied.
- Adopted the persona and used fixed seed `1` through `createRun` → `createSession` → `invokeTool` (no live model provider). Probes were run from a byte-identical copy of current `src/` (the shared workspace mount returned intermittent EIO during the run) with the pinned Bun at `/workspace/.tools/bun`.
- Traced all seven stages in prompt section 3 and verified every named source file/symbol in section 4. Lines cited are current-code lines.

## Fresh bottom line

**What works now.** The vertebrate path is genuinely wired, not a notice-only seam. All three tools are registered (`src/farmbench/tools/registry.ts:129`, `src/farmbench/tools/registry/wildlife.ts:22`): `scout_wildlife` (M/A/E), `install_wildlife_control` (M/A/E), `get_wildlife_status` (all phases, read-only). Seed-1 probes confirm real state mutation and settlement: scouting charges 2,500 cents and appends a noisy bounded observation; installing a deer fence charges 208,000 cents, posts a balanced `crop_protection`/`cash` ledger pair, and stores a capped dated control; `wildlifeFieldFactor` reaches crop quality through `fieldPestQuality` (`src/farmbench/engine/agronomy.ts:820`), so damage is real (field factor 1 → 0.971 after one control); observed pressure ≥0.3 surfaces a high/medium alert in `buildObservation` (`src/farmbench/engine/observe.ts:913`); efficacy decays and expires on the clock. Unlike several post-v2 dead seams, this one settles.

**What breaks now.** Four structural defects block a season-long exclusion strategy: (1) the `crop_damage` complaint never reaches neighbour standing — `wildlifeCropDamageComplaint` has no caller, so stage 6's standing effect is dead; (2) the 4-control cap has no pruning, so an expired control can never be re-installed — the persona's "re-install before damage peaks" is impossible after a full set is placed; (3) `noiseMultiplier: 0` publishes hidden pressure exactly, defeating the "noisy sightings / hidden truth never published" contract; (4) the 12-observation cap never frees stale records, so scouting dead-ends mid-season. Also: damage only starts once a control is installed (scout-only and no-seam fields take exactly zero damage), fallow scouting returns phantom pressure from noise alone, and the economic signal is small (observed 1-3% damage vs real control costs).

Post-v2 context: the shared remediation passes did not touch wildlife; the wiring above is present in current code and verified. Remaining open items needing external calibration/product decisions (profitability floors, fixed-cost/yield calibration) still apply, and wildlife damage is too small to change that picture on its own.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| WF-01 | High | NEW | `crop_damage` complaint effect on neighbour standing is dead code (`wildlifeCropDamageComplaint` has no caller; `complaintKindForEvent` omits it). |
| WF-02 | High | NEW | Expired controls cannot be replaced: 4-control cap with no pruning of expired records blocks re-installation. |
| WF-03 | Medium | NEW | `noiseMultiplier: 0` removes all noise and publishes exact hidden pressure via `scout_wildlife`. |
| WF-04 | Medium | NEW | 12-observation cap never releases stale records; season-long scouting dead-ends with `RECORD_CAP_EXCEEDED`. |
| WF-05 | Medium | NEW | Damage requires an installed control; scout-only/no-seam fields take zero damage, so "do nothing" has no wildlife penalty and a mismatched control makes things worse. |
| WF-06 | Low | NEW | Scouting a fallow/non-host field returns phantom pressure built purely from observation noise. |
| WF-07 | Low | NEW | Wildlife is not advertised as an opportunity in `get_observation`; discoverability relies on post-scouting alerts. |
| WF-08 | Info | NEW | Damage magnitude is small relative to control cost; no profitability floor, consistent with the known calibration gap. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — `get_wildlife_status` before any seam.
- [stage-2-scouting.md](stage-2-scouting.md) — noisy sightings, the scouting seam, and the noise leak.
- [stage-3-controls.md](stage-3-controls.md) — control profiles, species coverage, argument expressibility.
- [stage-4-installation.md](stage-4-installation.md) — priced ledger posting, caps, dated records.
- [stage-5-efficacy.md](stage-5-efficacy.md) — decay, expiry, re-install dead end, stage-weighted damage.
- [stage-6-alerts-and-standing.md](stage-6-alerts-and-standing.md) — alerts work; `crop_damage` standing effect is dead.
- [stage-7-profit.md](stage-7-profit.md) — does exclusion pay over a fixed-seed 365-day year.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Severity legend

- **Critical** — crashes the run, mints money, or makes the scenario unplayable.
- **High** — a core stage of the persona's loop is non-functional or permanently blocked.
- **Medium** — real leak, economic distortion, or mid-season reachability dead end.
- **Low** — misleading signal or discoverability gap; workarounds exist.
- **Info** — verified working, calibration context, or observation needing no code change.
