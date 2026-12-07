# Verification - npc-prairie

## Method

Source-first audit of the current tree. Verified in this session:

- Catalog row: 1,120 acres, NAV 780,000,000c, corn/soybean, crew 5, 9 machines, contractor 55%, aggressive (`src/farmbench/catalog/data/competitors/competitors.json`).
- Shared arena system, opening economics, summary exposure, booked-units share and elevator queue contention as verified in `npc-hansen`.

## Not verified

- How the `aggressive` behaviour changes arena actions (CP-N2).
- Any runtime outcome or economic magnitude (no probe).
