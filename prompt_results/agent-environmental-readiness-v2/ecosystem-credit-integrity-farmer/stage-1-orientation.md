# Stage 1 — Orientation

Question: does the agent see enrolled enterprises, credit balances, verification and NAV treatment?

## Design intent

`lat.md/marketing-channels.md` and `lat.md/validity.md` define ecosystem credit channels and what the simulation settles.

## What works (source-verified)

- `tools/registry/advanced-systems.ts:243` publishes an ecosystem status tool covering enrolment, verification, credits and NAV; `ecosystem-markets.ts#ecosystemCreditsNavCents:391-409` computes the NAV component; `observe` surfaces credit state with enabling tools.

## What is broken / missing for an AI agent

- No orientation blocker remains. Two enrollment paths look alike in status (finding 2), and the NAV component is gated by a free-text note (finding 3).

## How to fix

Add a `programKind` discriminator and a typed settlement stamp; keep the status surface.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: enrolled enterprises, balances, verification and NAV are observable.
