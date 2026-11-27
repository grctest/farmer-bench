# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year make the stacked campaign consequential and reward correct response, or is it cosmetic?

## Source-verified consequentiality

- Company-wide, the campaign is consequential when armed: staged events carry `compoundFactor` into priced losses (`events.ts:411-427`, `events-breadth.ts:121-142`), and overdue incidents post unbounded daily charges (`emergency-response.ts:411-467`). Flood playbook actions protect real machinery/structures (`emergency-response.ts:176-204`).
- `get_disaster_campaign` and `respond_to_incident` are reachable through the dispatcher, so an agent can pay the 250,000-cent retainer and respond.

## Evidence limitation

- The persona's published counterfactual is `machineLens('compound-disaster-campaign-farmer', 'machine condition + crop yield', SOUND, WORN, ['recovered','compound-damage'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:796-802`).
- `machineLens` is a declarative opening-state patch (`lifecycle-drivers-environmental.ts:457-471`); `environmentalLensCounterfactual` computes two NAVs from patched states (`:120-136`). It does not run a seeded campaign, fire stages, or exercise incident response.
- Root `README.md` reports the scripted driver unprofitable on seeds 1–3 and labels the benchmark partial; no fixed-seed compound-campaign profit result is committed.

## Runtime status

**Runtime-probed: none.** `bun` unavailable; no seed-1 campaign run, arming call or lens execution was performed. All claims are source-verified.

**Verdict:** mechanically consequential when explicitly armed; end-to-end reward for correct compound response is **unproven**, and the prompt's exact sequence is not shipped.
