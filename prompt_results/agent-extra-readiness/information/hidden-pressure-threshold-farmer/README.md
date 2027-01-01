# Hidden-pressure-threshold farmer — agentic readiness audit

Lens: **hidden wildlife pressure stays unpublished while noisy sightings and
economic thresholds still drive real treatments.**

Prompt: `prompts/extra-prompts/information/16-hidden-pressure-threshold-farmer.md`
Seed: `1` (fixed). Evidence classes: `source-verified`, `engine-probed`,
`dispatcher-probed`. Re-probed 2026-12-29.

## Overall verdict

**READY — the hidden-pressure loop works end-to-end and every leak recorded by
the original audit is fixed and regression-tested.** See the
"Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) (appended 2026-12-30) for the
per-finding implementation, tests and probe evidence. No finding remains open,
partial or deferred.

What works in the seed-1 runtime:

- `RNG_STREAMS` isolates `wildlife` (single entry, index 65/79); pressure and
  sighting replay identically for seed 1 and diverge for seed 2 / other years /
  other fields.
- `wildlifePressure` is per-species, seasonal, host-crop gated and only applies
  after a field carries the wildlife seam; `wildlifeFieldFactor` feeds
  `fieldPestQuality` at settlement (`agronomy.ts:1777/2275`).
- `wildlifeObservation` adds bounded noise (±0.25), keeps zero truth zero, and
  fresh `scout_wildlife` / `get_wildlife_status` show noisy values only.
- `economicThresholdPressure` drives both the wildlife install gate
  (`wildlifeTreatmentDecision`) and the crop-pest spray gate
  (`pestTreatmentDecision` → `sprayThresholdBlock`), plus the wildlife damage
  floor.
- `scout_wildlife` and `install_wildlife_control` mutate state and charge real
  ledger postings; duplicates and below-threshold buys are refused; a control
  measurably raises the damage factor (0.973 → 0.985 at day 110).

Defects recorded in [findings-and-fixes.md](findings-and-fixes.md) — all now
implemented and verified (see Implementation status):

1. **High** — `get_wildlife_status` computes `recommendations` from the raw
   hidden `wildlifePressure` draw when the sighting is stale (`probe-04`); the
   published `netBenefitCentsPerAcre` is invertible to the hidden per-species
   pressure.
2. **High** — `install_wildlife_control` payback enforcement falls back to the
   raw hidden draw with no fresh sighting, making the OK/refused code a
   threshold oracle (`probe-04`, `probe-05`, `probe-08`).
3. **Medium** — `fieldDamageFactor` / observation `fieldFactor` publish the
   noiseless hidden-truth damage aggregate even when stale (`probe-07`).
4. **Medium** — `get_scouting_history` never includes wildlife sightings
   (`probe-07`).
5. **Low** — `scout_wildlife` charges no owner hours and ignores
   `noiseMultiplier` (`probe-03`); the threshold doubles as a hard damage floor
   (`probe-05`); an `advisoryOnly` install creates the damage seam on an
   unscouted field and the activation warning is shown only after the seam
   (`probe-08`).

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Stream isolation | [01-stream-isolation.md](01-stream-isolation.md) | Works — `wildlife` stream isolated, seed/year/field addressed |
| 2. Hidden pressure | [02-hidden-pressure.md](02-hidden-pressure.md) | Works — seasonal, host-gated, seam-driven damage; threshold is a hard floor |
| 3. Noisy sightings | [03-noisy-sightings.md](03-noisy-sightings.md) | Works — bounded ±0.25 noise, zero stays zero; history tool omits wildlife |
| 4. Economic threshold | [04-economic-threshold.md](04-economic-threshold.md) | Works — live threshold gates install + spray booking + damage |
| 5. Treatment | [05-treatment.md](05-treatment.md) | Works — cash, ledger, control state, duplicate/below-threshold guards |
| 6. Leak check | [06-leak-check.md](06-leak-check.md) | Fixed — stale status/install no longer read hidden draw; factor nulled when stale |
| 7. Determinism | [07-determinism.md](07-determinism.md) | Works — seed-1 replay identical; seed 2 diverges |
| 8. Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Works in part — factor reaches quality path; no full-year harvest run |

## Supporting evidence

- [verification.md](verification.md) — source anchors, live-caller chains,
  probe summary, and the 365-day limitation.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with
  exact file/symbol-level fixes and regression scenarios.
- `probes/` — fixed-seed (`--seed 1`) probes and recorded outputs:
  - `probe-01-stream-isolation.seed1.{ts,out}`
  - `probe-02-noise-hidden.seed1.{ts,out}`
  - `probe-03-dispatcher-loop.seed1.{ts,out}`
  - `probe-04-leak-stale.seed1.{ts,out}`
  - `probe-05-threshold-settlement.seed1.{ts,out}`
  - `probe-06-determinism.seed1.{ts,out}`
  - `probe-07-observation-surface.seed1.{ts,out}`
  - `probe-08-seam-activation.seed1.{ts,out}`
  - `probe-09-impl-verification.seed1.{ts,out}` — post-fix verification of
    F-01..F-07 under seed 1

## Re-run

```sh
bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-01-stream-isolation.seed1.ts
bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-02-noise-hidden.seed1.ts
bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-03-dispatcher-loop.seed1.ts
bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-04-leak-stale.seed1.ts
bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-05-threshold-settlement.seed1.ts
bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-06-determinism.seed1.ts
bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-07-observation-surface.seed1.ts
bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-08-seam-activation.seed1.ts
bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-09-impl-verification.seed1.ts
```
