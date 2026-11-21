# Prompt: The vertebrate-pest farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a wildlife-damage manager** whose edge is exclusion — scouting deer, geese, crows, voles, and rabbits, then installing netting, exclusion, repellent, and rodent controls before stage-weighted damage compounds. The purpose is to find out whether this narrower wildlife tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/precision-agronomy.md` — Vertebrate pests (seeded pressure, controls, noisy sightings, alerts).
- `lat.md/crops.md` — Yield and harvest (damage factors feeding quality).
- `lat.md/community-welfare.md` — Community standing (crop-damage complaint kinds).
- `lat.md/finance.md` — Ledger postings for control installation.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — wildlife tool surface, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a wildlife-defended operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this uneaten farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent scouts for pressure, installs matched controls, watches efficacy decay, and re-installs before damage peaks. It does not spray insects, trade, or run livestock — wildlife exclusion is the whole edge, and unlike the IPM scout it tests the seeded vertebrate path rather than the insect/disease path.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_wildlife_status`; does the agent see observed pressure without ever seeing hidden draws?
2. **Scouting** — noisy bounded sightings per species and season, and the seam-creating effect of scouting.
3. **Controls** — exclusion, netting, repellent, and rodent profiles with costs and crop coverage.
4. **Installation** — priced installation posting to the ledger with capped, dated controls per field.
5. **Efficacy** — control efficacy decay and expiry, and stage-weighted damage while protected or exposed.
6. **Alerts and standing** — high-pressure alerts and crop-damage complaint effects on neighbour standing.
7. **Profit** — does a fixed-seed 365-day year reward timely exclusion and punish unprotected fields through damage, or is wildlife cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a defended year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/wildlife.ts#` (`WILDLIFE_PROFILES`, `WILDLIFE_CONTROLS`, `wildlifePressure`, `wildlifeFieldFactor`, `wildlifeObservation`, `recordWildlifeObservation`, `installWildlifeControl`, `controlEfficacy`, `wildlifeAlerts`), `src/farmbench/core/rng.ts#RNG_STREAMS` (the isolated `wildlife` stream).
- `src/farmbench/engine/agronomy.ts#fieldPestQuality` — wildlife factor reaching crop quality with a damage factor of exactly 1 where the seam is absent.
- `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` (`crop_damage`) and standing effects.
- `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status` tools — are species, field, and control arguments expressible with seeded outcomes?
- `src/farmbench/engine/observe.ts#buildObservation` — do sightings, active controls, and pressure alerts surface with enabling tools before damage peaks?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit insect/disease control, fertility, irrigation, or marketing except where a wildlife decision directly changes them. The lens is whether vertebrate-pest management is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/vertebrate-pest-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
