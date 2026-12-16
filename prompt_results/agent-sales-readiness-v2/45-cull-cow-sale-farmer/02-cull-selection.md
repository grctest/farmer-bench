# Stage 2 — Cull selection

Question: can the agent identify a cullable animal and read back the attributes the price depends on?

## What works

- **source-verified** The agent can name `animalIds`; the sale validates them against the herd's individuals and refuses unknown ids (`registry-livestock.ts:2825-2840`), and `rawIds.length` must equal `head` (`:2810-2820`).
- **source-verified** Per-animal weights drive the listed price: the sale averages the named animals' `weightKg` (falling back to herd average or species default) before calling `defaultCullPriceCentsPerHead` (`liveSaleListedPriceCentsPerHead`, `registry-livestock.ts:2519-2568`).
- **source-verified** Cull class/lateness come from `cullClassForHerd` (lactation, SCC, lameness, age), not from the caller.
- **source-verified** A caller may only self-report a *more discounted* class or a *later* date; a premium or earlier assertion is rejected and echoed (`:2745-2780`).

## What is missing for an agent

- **source-verified** Condition score and weight are read from the herd/individual state but not shown with the per-animal price before the sale; the agent cannot compare animals without selling.
- **source-verified** The class discount table (`CULL_CLASS_DISCOUNT`) is not exposed as a readout.

Fix: expose a per-animal cull quote tool (`head`, class, weight, price) without mutating state.
