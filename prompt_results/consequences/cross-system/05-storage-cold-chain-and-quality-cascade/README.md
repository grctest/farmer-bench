# Consequence audit — storage, cold chain and quality cascade

Scope: the persisted lot quality truth from intake through drying, bin storage, milk tank,
egg holding, forage curing, produce/flower holding, honey storage and fish health, and its
consumption by every buyer/disposal outlet. Enterprises are coupling paths, not the subject.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat 2 and 3 not re-probed) |
| Ruleset | standard |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation / difficulty / stance | baseline / standard / pragmatist |
| Horizon | 365 days (730-day claims not re-probed) |

Runtime is **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Every claim
below is source-derived from the current tree; no test, lint, typecheck, `lat check` or provider
was run.

## Evidence classes

- **source-verified** — read in the current source with a cited symbol.
- **committed-artifact** — design text in `lat.md/`.
- **runtime-probed** — none in this report.
- **historical** — prior `prompt_results/` audits, used only as leads.

## Overall verdict

**Partially functional.**

- **Technical support: Partial.** The grain Night cascade is fully wired: one shrink formula
  (`grainNightShrinkLoss`), silo-heating shrink and notice, grade aging, co-storage risk stamp
  and the storage/heating ledger posts all run in `market-system.ts` (`:561`, `:571-596`,
  `:599-629`, `:630-643`). The single sale-grade gate `effectiveGradeForLot` is read by spot,
  elevator, direct/channel and specialty paths (`markets.ts:785`, `market-channels.ts:146`,
  `logistics.ts:1693`). Perishable writers are wired into Night passes
  (`advancePostharvestNight`/`advanceForageNight` in `labor-system.ts:501-502`,
  `advanceStoredCropQuality` in `agronomy.ts:2139`, `dairyTankTick`/`tankDumpNotice` in
  `livestock-tick.ts:613,1523`, `advanceHoneyStorage` in `bees-winter-storage.ts:108`). The
  gap is that the pre-sale observability readout and the sale gate do not compute the same
  mycotoxin index (F-01).
- **Economic result: Partial.** Degraded lots regrade, shrink, and post realized storage and
  heating losses to the ledger, and buyers consume the shared grade. But the same lot can be
  shown as low-risk in the observation while the sale gate grades it `sample`, so the
  economic signal an operator sees before selling can disagree with the settlement.

## Coverage caveats

- No storage profile, grade, shelf life or hold code was invented; only symbols present in
  the current tree are cited.
- Dairy, fish, honey and flower chains were traced to their anchors but not exercised at
  runtime; their gate docs record source-verified wiring only.
- 730-day and `realism_v1` claims are not re-probed in this audit.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
