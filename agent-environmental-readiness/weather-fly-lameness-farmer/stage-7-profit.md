# Stage 7 — Profit

The persona's 365-day question is whether a fixed seed rewards shearing and hygiene and punishes fly/lameness through health and condition loss. It does not: no published fixed-seed year is profitable, and the husbandry health/condition channel is neutralised upstream, so the best husbandry play cannot move NAV meaningfully.

## What works

- The full season machinery is live and comparable: four phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`); `scoreFarmRun` reports both holding and forced-liquidation bases (`src/farmbench/engine/scoring.ts#scoreFarmRun`; [[lat.md/scoring#NAV and outcomes]]).
- Husbandry actions do settle real cash where they are wired: `fly_control` and `footbath` post `veterinary`/`cash` ledger pairs (`src/farmbench/tools/livestock/registry-livestock-parasites.ts:239-247,195-203`), `husbandry_task` pays its published cost (`src/farmbench/tools/registry/animal-care.ts:239-252`), and `checkBarnHygiene` posts a `bedding` ledger entry (`src/farmbench/engine/predation.ts:336-344`). Wool can be collected into an inventory lot and sold (stage 4).
- Welfare pricing is live: `herdWelfare` gives `healthPct` a 20-point weight (`src/farmbench/engine/livestock-welfare.ts:110`) and `welfarePremiumMultiplier` reaches livestock sale cash (`src/farmbench/tools/livestock/registry-livestock-sales.ts:453`; [[lat.md/livestock-systems#Welfare and husbandry]]). In principle health loss can reach price.

## What is broken or missing for an AI agent

- **No profitable fixed seed.** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3), `profitable:false` on all three, with one harvested crop lot. [[lat.md/validity-evidence#Baselines]] The root `README.md:3-7` and [[lat.md/agent-readiness#Post-v2 remediation pass]] state that fixed-cost/yield calibration still needs external data and no profitability floor is enforced.
- **Husbandry cannot reach the welfare price channel** because health is pinned at 100 for a fed herd (stage 6): `welfarePremiumMultiplier` sees the same score regardless of fly control, footbath, shearing or hygiene, so the premium is constant across strategies.
- **Shearing's production effect is tiny and not seasonal enough to matter**: `SHEAR_HEAT_RECOVERY_SHARE = 0.5` only applies when `tMaxC >= 32` (`livestock-husbandry.ts:331-348`), and sheep strike relief reduces a 0.4/day *health* penalty that (stage 6) is itself neutralised.
- **Hygiene and fly control are pure costs in the current settlement**: they post ledger debits, and their only benefits are a disease-introduction modifier (`predation.ts:476-484`) and a penalty that does not accumulate into health (`livestock-husbandry.ts:476-487`). An agent doing everything right loses the fees without recovering them.
- **No husbandry-aware driver or counterfactual exists.** The only published year is `scripted_farm_year`, which is a crop-and-layer script (`README.md:5`, `src/farmbench/runner/scripted.ts`); there is no shearing/hygiene scenario and no reconciliation that would let a fly/lameness strategy be scored.
- Runtime verification of a seed-1 husbandry driver was impossible here (no `bun`, injected EIO), so profit claims rest on the committed baseline artifact rather than a fresh probe.

## How to fix

- After F-01–F-03 are fixed so pressure reaches health/condition/cash, add a `fly_lameness_husbandry` driver that buys a sheep herd, registers predation, runs `fly_control`, `footbath`, `husbandry_task shear` and `checkBarnHygiene` on a fixed seed, publishes its score band in `docs/reference/`, and asserts a managed arm beats an unmanaged arm on NAV.
- Enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates after rebalancing fixed draw/rent/capital or livestock product yields; do not paper over the gap with arbitrary constants ([[lat.md/agent-readiness#Final remediation pass]]).
- Reconcile husbandry cost and benefit in the tool result and observation: echo `penaltyAvoidedCents`/`healthRecoveredPct` so an agent can see that a paid action earned its keep.
- Restore a runnable fixed-seed probe in this environment (`bun` available, no injected EIO) and re-run the audit's runtime half.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json` (seeds 1/2/3); `README.md:3-7`; `scoring.ts#scoreFarmRun`; `livestock-welfare.ts:110,157`; `registry-livestock-sales.ts:453`; `registry-livestock-parasites.ts:195-203,239-247`; `animal-care.ts:239-252`; `predation.ts:336-344,476-484`; `livestock-husbandry.ts:331-348,476-487`. Runtime probe unavailable (no `bun` / injected EIO), see folder README.
