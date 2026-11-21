# Prompt: The beneficial-insects farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a biological-control releaser** whose edge is living allies — buying beneficial releases that suppress named pest guilds for a bounded window instead of spraying. The purpose is to find out whether this narrower beneficials tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/precision-agronomy.md` — Beneficial insects (profiles, field factors, trailing neutrality).
- `lat.md/crops.md` — Yield and harvest (pest pressure feeding quality), Greenhouse climate and IPM.
- `lat.md/compliance-trade.md` — Application label checks (what a skipped spray avoids: REI, drift, resistance).
- `lat.md/finance.md` — Ledger postings for release purchases.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — beneficials tool surface, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a release-based pest program is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this spray-free-when-possible farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys releases matched to pest guilds, times them inside persistence windows, and skips the sprays they replace. It does not calibrate sprayers, trade, or run livestock — living control is the whole edge, and unlike the IPM scout it tests the purchase-and-persist path rather than the treat-or-wait decision.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — pest guild pressure per field; does the agent see which guild a release would suppress?
2. **Profiles** — target pests, efficacy, cost, and persistence per beneficial profile.
3. **Release** — purchase postings, capped field records, and timing inside the effective window.
4. **Suppression** — field pest-quality factors scaling damage down while a release is active.
5. **Neutrality** — runs without releases staying bit-identical (trailing-factor discipline).
6. **Spray interplay** — avoided REI, drift, resistance, and coverage costs where releases replace sprays.
7. **Profit** — does a fixed-seed 365-day year reward well-timed releases and punish mistimed ones through damage and cost, or are beneficials cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a biological year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/beneficials.ts#` (`BENEFICIAL_PROFILES`, `releaseBeneficials`, `beneficialFieldFactor`).
- `src/farmbench/engine/agronomy.ts#fieldPestQuality` — beneficial factor actually scaling pest damage, and trailing-neutral behaviour without releases.
- `src/farmbench/engine/pests.ts#` (`PEST_PROFILES`, `advancePestPressure`, `pestTreatmentDecision`), `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor` and under-cover release interplay shown by `manage_greenhouse status`.
- The `release_beneficials` tool — are profile, field, and timing arguments expressible and posted to the ledger with bounded records?
- `src/farmbench/engine/observe.ts#buildObservation` — do guild pressure, active releases, and expiry surface with enabling tools before the window lapses?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit spray equipment, fertility, irrigation, or marketing except where a release decision directly changes them. The lens is whether biological control is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/beneficial-insects-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
