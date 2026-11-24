# Stage 7 — Profit (v4)

**Works.** There is an agent-visible cash path for finished goods (`sell_product`, `sell_direct`), and line capital is booked at full resale (F-08 FIXED), so a batch can post real cash rather than a book-only value. The published reference flags are verified bidirectionally: `docs/reference/scripted-year-baseline.json` records seed 1 at −478,835¢ (`profitable:false`) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 sets only the published-flag threshold, and `:40-49` fails closed when a published flag disagrees with recomputed profit. (N-3 is PARTIAL).

**Limit.** A value-added-specific payback figure (line capital + energy vs finished-good revenue) was **not re-probed** in v4; the reference floor is whole-farm. The v3 claim that "no tool sells a finished-good lot" is obsolete, but persona-pure payback is not asserted. Cured-good price remains a provisional constant (`PROCESSING_LINES.curing.salePriceCentsPerKg = 3000`, `value-added-processing.ts:126`) — a calibration concern for the adjacent swine persona.

**Fix (if persona-pure payback matters).** Publish a dedicated value-added reference band and check it alongside the bidirectional whole-farm flag verification.
