# Gate 10 — Repeatable and economical

A second cycle reaches terminal state without harness faults; support-cost evidence is separate from economic viability. Evidence class: **source-verified** plus **committed-artifact**; no runtime.

| Claim | Evidence |
|---|---|
| Deterministic multi-season runs | seed-addressed draws, canonical hashing, `runDispatcherNoopYears`, scripted `--years` |
| Terminal outcomes | `bankruptcyReason`, `scoreFarmRun` |
| Guard paths fail safely | repair/shop/treatment/disposal handlers return typed codes (`UNKNOWN_MACHINE`, `REPAIR_ALREADY_PENDING`, `ALREADY_SETTLED`, `NOT_READY`, `ALREADY_CONTAINED`, `INSUFFICIENT_FUNDS`, `PARTS_UNAVAILABLE`, `NO_SUCH_LOT`, `LOT_NOT_REFUSED`, ...) |
| Bounded settlement | integer cents; clamps per gate 3 |
| Support cost separate from viability | recovery expenses are postings; the score keeps NAV bases and profit; the committed scripted reference year is unprofitable on seeds 1–3 (README, committed-artifact) |

## Economic caveat

F11-01 makes the repair loop economically generous at low condition, and F11-02 weakens a documented food-safety refusal. Neither causes a harness fault.

## Verdict

Gate 10 passes for terminal/repeatability; economic integrity is qualified by F11-01/F11-02.
