# Stage 2 — Enrollment

Question: can the agent enroll land and does it mutate state?

## Design intent

`lat.md/marketing-channels.md` and `lat.md/environmental-systems.md` define credit enrollment and the stewardship practices that qualify.

## What works (source-verified)

- `enroll_ecosystem_market` (`advanced-systems.ts:1541`) issues credits gated by `ecosystemPracticeEligible`; `enrollLandEnterprise` (`land-enterprises.ts:132`, tool at `registry/land-enterprises.ts:44`) books a real annual land-enterprise payment. Both mutate state.

## What is broken / missing for an AI agent

- **Low finding:** the two paths are easily confused — one issues credits, the other books an annual payment with no credits — and neither description carries a `programKind` discriminator. An agent can enroll via the land-enterprise tool and expect credits.

## How to fix

Add a `programKind` discriminator to both tool descriptions and results, naming which path issues credits.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: enrollLandEnterprise (:147) is a real state change; path confusion and rejection labels (Low) remain open.
