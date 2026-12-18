# Rabbit (`rabbit`) — entity-readiness audit

- Prompt: `prompts/plan-prompt/wildlife-05-rabbit.md`
- Scope: the single `rabbit` vertebrate pressure (Rabbit, peak day 60, spread 110, vulnerable days 0–90, 0.035 damage/animal-day) and its controls, observation, damage path and economics.
- Evidence basis: **source-first**. Current source/docs were re-derived before consulting the prior report; the prior report in this folder was treated as a historical lead only. No `bun test`, no check chain, no live model provider, no fixed-seed dispatcher probe. Nothing here is **runtime-probed**.

## Persona, seed and horizon (recorded for all evidence)

- **Fixed seed:** `'farmbench'` — the fallback seed used by `scout_wildlife`, `install_wildlife_control` and `get_wildlife_status` when no dispatcher-context seed is supplied (`src/farmbench/tools/registry/wildlife.ts`, lines 44–45, 161, 198). Chosen because no runtime probe is authorised; all arithmetic below (bands, thresholds, caps, cost) is seed-independent, and the per-day `uniform` draw is explicitly **not re-probed**.
- **Ruleset:** standard single mode, no `WildlifeFieldState.strictDamageGate`, default public payback enforcement (`advisoryOnly !== true` ⇒ `requireEconomicPayback = true`).
- **Opening scenario:** one planted rabbit-host field (alfalfa; soybean/wheat are equally host), day 1 morning phase, cash sufficient for one `scout_wildlife` visit and one `repellent` install.
- **Horizon:** 365 days × 4 phases (1,460 ticks), one crop year. Terminal state and a second-season repeat were **not** runtime-probed; seed-relative claims are **source-verified** arithmetic only.

## Overall verdict

**Partially functional.**

- **Technical support (source-verified):** the loop exists end to end — seeded `rabbit` pressure on the dedicated `wildlife` RNG stream, bounded noisy scouting, a live economic floor, a seam-gated damage factor folded into `fieldPestQuality` and persisted to stand/cumulative quality and the harvested lot, a priced capped control with habituation, alerts/complaints, ledger settlement and invariant bounds. Four source-verified caveats keep it short of full: the payback guard prices the 0.18 damage cap rather than the 0.035 per-day path (RAB-01); status/install fall back to hidden pressure on a stale sighting and publish an exact `fieldDamageFactor` (RAB-02); the seasonal band runs ~79 days past the vulnerable window (RAB-03); the only rabbit control is multi-target, short-lived and decays to ~0.11 efficacy (RAB-04).
- **Economic viability:** **not verifiable** from source. No paired treated-vs-untreated lot-quality proof and no runtime probe; generic reference profitability or one seed cannot establish rabbit profitability (RAB-08).

## Finding counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 4 | RAB-01, RAB-02, RAB-03, RAB-08 (evidence gap) |
| Medium | 1 | RAB-04 |
| Low | 3 | RAB-05, RAB-06, RAB-07 |

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-profile.md` | Fully functional |
| 2 | `stage-02-seeded-pressure.md` | Partially functional (band/window mismatch) |
| 3 | `stage-03-threshold-floor.md` | Partially functional (floor mispriced) |
| 4 | `stage-04-live-damage.md` | Partially functional (exact factor published) |
| 5 | `stage-05-control-install.md` | Partially functional (short-lived, multi-target) |
| 6 | `stage-06-observation-alerts.md` | Partially functional (stale hidden-pressure fallback) |
| 7 | `stage-07-failure-modes.md` | Partially functional |
| 8 | `stage-08-profit-invariants.md` | Not verifiable (economics) |

Supporting documents: `findings-and-fixes.md`, `verification.md`.
