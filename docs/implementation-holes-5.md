# Implementation Holes — Remaining Work (Round 5)

**Status:** the Round-5 wiring-and-chains wave and its parallel streams are
implemented and integrated. Full `bun run check` passes (760 tests across 140
files). Implemented sections were removed on 2026-11-09.

## Remaining

1. **External calibration review (M13-10).** Every material catalog value still
   needs a sourced, reviewed value and calibration band. `bun run
   calibration:report --strict` currently fails closed because 140+ claims are
   low-confidence or estimate-sourced.
2. **Published pilot bands and comparison.** Plan 24 §12.2 bands, the USDA-style
   ±15% yield pass and insurance loss-ratio proof remain open after the
   calibration review.

No in-scope Round-5 mechanic is missing.
