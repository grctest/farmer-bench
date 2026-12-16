# Stage 7 — Negative test

Question: attempt to sell deadstock; confirm no cash is posted and record whether the failure is
explicit or silent.

## What works

- **source-verified** The failure is explicit, not silent. Naming dead animal ids in `sellLivestock` returns `DEADSTOCK_NOT_SALEABLE` with `domainCode: 'DEADSTOCK_NOT_SALEABLE'` and `reason: 'deadstock must be disposed of, not sold'` before any revenue or herd mutation (`registry-livestock.ts:2850-2885`).
- **source-verified** A herd-level sale gate also returns `DEADSTOCK_NOT_SALEABLE` when the herd selection is dead (`registry-livestock.ts:2640-2680`; `livestock-cohorts.ts:1706-1800`), and the sale tool maps it to the published rejection code (`:216-220`).
- **source-verified** `DEADSTOCK_NOT_SALEABLE` is a registered tool code (`tools/tool-codes.ts`).

## What is missing for an agent

- **source-verified** The rejection does not name the disposal enabling tool or the deadline, so the agent must know `animal_care dispose` and the compounding clock.
- **source-verified** A dead animal not named by id can still be counted in a herd-level sale of live animals? The gate uses herd/animal state; a herd with deadstock has its dead animals excluded from `removedAnimalIds`? The sale removes `head` live animals via `removeHeadAndValue`, and deadstock is handled by the gate, so a mixed herd can still sell live head while deadstock remains (and compounds).

Fix: include `enablingTool: animal_care dispose` and the deadline in the rejection, and warn when the herd still has undisposed deadstock.
