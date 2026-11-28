# Stage 3 — Acre removal

**Stage verdict: works for easement only.** **Evidence: source-verified.**

Intent: `lat.md/crops.md#Crop development`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` enrolling each kind then advancing crop development; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source sets `enrolledAcres`/`enterpriseUse` only when `restrictsCropping` is true (`:206-218`); easement true (`:37`), lease false (`:45`).
- Source symbols inspected: `engine/land-enterprises.ts#croppingAcresForLandEnterprise` (`:24-29`), `#enrollLandEnterprise` (`:206-218`); `engine/agronomy.ts` skip for fully committed fields (`lat.md/land-water#Reconsidered land enterprises`).

Easement acre removal is real; hunting lease does not remove acres (F-02), matching the design docs.
