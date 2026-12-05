# Stage 2 — Mate selection

Gate verdict: **Partially functional** (source-verified). Advisory ranking is
live and ledger-derived; it never binds a breeding and the ceiling is not
enforced at breed time (stage 3 finding).

## Evidence matrix

| Tool / action | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock action=genetics\|mating_plan` | livestock entries | `manageLivestockDepth` genetics branch | none (read-only return) | n/a | none written | recommendations[] | none | registry-livestock-depth.ts:236-259 | source-verified | Advisory only |
| `get_genetics` recommendations | (stage 1) | `matingRecommendations` | none | n/a | none | recommendations | none | depth.ts:871-897 | source-verified | Advisory only |
| `selectMatings` / `selectionIndex` / `inbreedingCoefficient` | engine | pure functions | — | — | — | — | — | engine/livestock-genetics.ts:238,259,298 | source-verified | Partial |

## Trace

- **Candidate authority (good):** `matingRecommendations` (depth.ts:871)
  builds candidates **only** from the genetics ledger via
  `ledgerBreedingCandidates` (livestock-genetics.ts:554–610); caller-supplied
  sire/dam arrays are parsed (`parseBreedingCandidates` :905, EPDs replaced
  by catalog reference values) but returned as `hypotheticalSires/Dams` and
  **never fed to selectMatings** (879–896). Prompt's historical BG-15 note
  ("hypothetical-only") matches current source. Forged EPDs cannot move
  rankings. ✓
- **Ledger candidate fabrication (bad):** ledger candidates get
  `conditionScore: 3` hard-coded and `ageDays: 730` when no birth ordinal
  exists (livestock-genetics.ts:595–600). `selectMatings` rejects dams
  <365d or condition <2.5 (:333) — a gate that ledger candidates
  (born records with dates) can trip only via bornYearIndex/Day; undated
  records sail through at 730d/3.0. Replacement-role records become dams
  (:580–585) regardless of sex (no sex field on records). Medium.
- **Inbreeding precedence bug:** `selectMatings` computes
  `sire.inbreedingPct ?? dam.inbreedingPct ?? inbreedingForPair?.() ??
  inbreedingCoefficient(ancestors)` (:322–326). A candidate's *own*
  inbreeding coefficient (how inbred the parent is) is used as the *mating*
  coefficient (parent×parent relatedness) when present — and ledger
  candidates never carry inbreedingPct, so in the live path it falls to
  `inbreedingForPair` = `pedigreeInbreedingPct` (depth.ts:894–895), which
  is correct. The precedence flaw is therefore latent for ledger path but
  live for any direct engine caller passing explicit candidate coefficients
  (tests/catalog tools). `pedigreeInbreedingPct` itself
  (livestock-genetics.ts:467–478): base 100/2^4=6.25, shared ancestors ×3.125,
  capped 25 — a coarse step function (one shared ancestor at depth≤4 = 3.13%,
  two = 6.25% = ceiling). Ceiling check is `>= maxInbreeding` (:330) while
  message says "above ceiling" (:331) — equality rejects. Low/Medium.
- **Selection index:** `selectionIndex` normalizes by Σ|weights| (:246–252);
  goals per species (`DEFAULT_SELECTION_GOALS` :87–127, beef/dairy/sheep/swine;
  fallback weaning 0.5/calving 0.5 in depth.ts:237–239 for feedlot etc.).
  EPD units are *not* converted here: catalog beef traits are in lb
  (`*_lb`), ledger epds stored raw; expectedProgeny averages raw values
  (:275–295) — ranking mixes units consistently within a trait, acceptable
  for ranking, but `minimumCalvingEase` comparisons compare raw catalog
  magnitudes across traits only within same trait. Partial.
- **No mutation / no binding:** recommendations are pure advice; nothing in
  `manageLivestockDepth` genetics branch writes breeding state (236–259
  returns state unchanged). The agent must copy sireId/damId into
  `breed` — which (stage 3) accepts any sireId string with no ceiling
  re-check. **The ceiling exists only in this advisory.**
- Empty candidates → `VALIDATION_ERROR 'genetics requires sire and dam
  candidates'` (depth.ts:247–253) — a read returning an error code for an
  empty ledger; get_genetics equivalent returns empty recommendations OK.
  Inconsistent but non-destructive. Low.

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ (pure) · Effective — advisory only,
fabricated age/condition for undated records · Observable ✓ (reasons array) ·
Settled n/a · Repeatable ✓.
