# Stage 6 — Sales

**Current state: works — two outputs settle independently.**

Crop and livestock/honey lots settle through separate public tools (`sell_spot`, `sell_product`, `sell_forage`) with no cross-contamination: the v3 honey-grade and graded-harvest fixes hold (grade reaches lot value and sale cash), and `process_livestock` mints the cull/carcass lots that product aliases need. `sell_forage` is the feed-category outlet. Benchmark crop settlement is wired (dry + deliver before `sell_spot`). **Residual (IE-9):** a manure haul sale credits cash without a lot. Source-verified, runtime not re-probed.
