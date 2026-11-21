# Prompt: The pasture and grazing-lease farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a grass renter** whose edge is leased forage — taking pasture by the acre or AUM, rotating grazing within rest and residual rules, and converting grass into herd condition without owning the ground. The purpose is to find out whether this narrower grazing-lease tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Leases (pasture and grazing terms, AUM pricing).
- `lat.md/livestock-systems.md` — Housing and grazing (paddock rest, residuals, pasture growth, stocking density, overstocking).
- `lat.md/livestock.md` — Herds (reserves fed by grazing, mortality on shortage).
- `lat.md/finance.md` — Ledger postings for lease payments.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — lease and grazing tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night grazing passes, and the public tool surface are supposed to work, and what a leased-grass herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this grass-fed-on-rented-ground herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent leases the acres or AUMs the herd needs, rotates paddocks on rest and residual rules, watches stocking density, and rests pasture back to growth. It buys no pasture, formulates no TMR, and runs no health programmes — leased grass is the whole edge, and unlike the pure tenant (who leases cropland) or the rotational-grazing owner, it tests the rented-pasture seam: AUM math plus rotation discipline.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — herd forage demand versus leased grazing days; does the agent see the grass budget?
2. **Leasing** — per-acre and per-AUM pasture terms and their payment schedules.
3. **Rotation** — paddock checks, rest-day requirements, residual-height floors, and rotation enforcement.
4. **Growth** — pasture regrowth during rest, parasite decay between grazings, grazing-days-available bounds.
5. **Stocking** — density in animal units per hectare, overstocking condition and mortality penalties.
6. **Reserves** — grazed feed reaching reserves, cover days, and condition effects.
7. **Profit** — does a fixed-seed 365-day year reward disciplined leased grazing and punish overstocking through condition and lease cost, or is the lease cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block grass-fed growth. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents` via `lease_pasture`, `src/farmbench/engine/grazing.ts#` (`PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM`, `checkRotation`, `grazePaddock`, `restPaddockGrowth`, `PARASITE_DECAY_PER_REST_DAY`).
- `src/farmbench/engine/housing-grazing.ts#` (`AU_PER_HEAD_BY_SPECIES`, `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `pastureGrowthKgHa`, `grazingDaysAvailable`, `manureHandlingEconomics`).
- `src/farmbench/engine/livestock-reserves.ts#` (`reserveCoverageDays`, `allocateSequentialShares`, `conditionDrift`), `src/farmbench/engine/land-water.ts` failed-fence gating of pasture assignment.
- `lease_pasture` and graze/paddock tools — are acre/AUM, herd, and rotation arguments expressible and settled into both lease and herd state?
- `src/farmbench/engine/observe.ts#buildObservation` — do grazing days, rest clocks, density, and lease dues surface with enabling tools before pasture is overgrazed?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit cropland leases, purchased feed, breeding, or marketing except where a grazing decision directly changes them. The lens is whether leased grazing is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/pasture-grazing-lease-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
