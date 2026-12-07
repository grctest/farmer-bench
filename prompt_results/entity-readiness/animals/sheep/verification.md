# Verification - sheep

## Method

Source-first audit of the current tree (`plans/`/`deferred/` not read). Verified in this session:

- Catalog row and caps: sheep 8-80, 25000c/head, 2 kg feed, 5 L water, 1 kg manure; housing cap 80.
- Ration card with `forbidden: ['mineral-mix']` and the `FORBIDDEN_COMPONENT` path; copper constants (`COPPER_TOXIC_MG_PER_HEAD = 50`, cattle mineral copper) and `assessCopperPoisoning`.
- `BREEDING_WINDOWS.ewe = 240 d / BCS 2.5 / 147 d`; litter accumulator 1.5.
- Annual shear gate (`woolLastShearYearIndex`), `WOOL_KG_PER_HEAD = 3.5`, `woolGradeForHerd` from persisted fleece state.
- Flystrike risk 0.4 unshorn vs 0.15 shorn; shear relief consumed by the tick.
- Product prices wool 113c/lb and lamb 180c/lb.
- Shared sale gate, manure accounting, mortality and invariants.

## Not verified

- Runtime behaviour and profitability (no probe).
- Ram EPD -> lamb consequence (SH-F04).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited and nothing was inferred from unreadable files.
