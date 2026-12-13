# Stage 7 - Decision and settlement

Verdict: **partial**. Acting on a rumour can change a decision, but a flag
cannot change a work order or a settled outcome.

## What the stage promises

Acting on a rumour or flag should change a work order or a settled outcome.

## What the code does

- Rumours are pure observations (`stateChange: false`,
  `src/farmbench/engine/info-network.ts:260`); their decision value is that the
  agent can act on them through ordinary tools (sell, hire, contract), and the
  price claim is grounded in recorded closes (264-327).
- Flags reach only `get_advice` fidelity (stage 6); no work-order registry
  reads `knowledgeFlags` (grep over `src/farmbench`).
- Event attendance settles cash and owner hours immediately
  (`src/farmbench/tools/registry/info-events.ts:66-79`); there is no later
  settlement of the flag itself.

## What works

- A rumour can change an agent decision without mutating state - the correct
  separation for an information system.
- The price rumour's claim is anchored to two real closes, so it is not
  fabricated.

## What is missing

- No work-order or settlement code consumes a flag, so "flag changes a settled
  outcome" is false today. The only measurable effect is a tighter advice band
  (finding RR-01).

Runtime: **not re-probed**.
