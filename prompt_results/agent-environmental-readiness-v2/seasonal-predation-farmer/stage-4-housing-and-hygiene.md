# Stage 4 — Housing and hygiene (seasonal predation)

## Intent

`lat.md/community-welfare.md#Housing and pasture` intends night shelter and barn hygiene to be guarding actions that mutate state and reduce losses.

## Verified implementation

- `checkBarnHygiene` (`engine/predation.ts:554-589`) is a paid mutation writing bedding/pest state, reachable via `manage_predation` (`tools/registry/predation.ts:131`). `source-verified`.
- Housing predation shares are applied in `engine/housing.ts:177-262`. `source-verified`.
- Guardians and controls are consumed by `predationRisk` (`predation.ts:399-413`), and guardian deterrence is live. `source-verified`.

## Verdict

**Partial.** Hygiene does **not** reduce predation kills: `predationRisk` (`:364-421`) reads controls, guardians, disposal and carcasses, but not bedding/pest state. That state reaches only `predationIntroductionMultiplier` (disease, `livestock-tick.ts:906`). Finding **F3** (MEDIUM) — an agent buying hygiene to stop kills is misled.

## Fix

Add a bounded bedding factor to `predationRisk`, or document hygiene as disease-only in `lat.md/community-welfare.md#Housing and pasture`.
