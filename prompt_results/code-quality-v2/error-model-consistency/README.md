# Error-model consistency — re-audit (current source)

Read-only re-audit of the typed error taxonomy, canonical tool codes, caught-value normalization and fallback warnings. All prior findings were re-checked against current source.

**Verdict:** the taxonomy, closed code union, dispatcher narrowing and fallback-warning sink are intact. The main live gap is 36 inline caught-value conversions that bypass `errorMessage`, including the highest-impact evidence paths. The dispatcher now remaps rolled-back envelopes correctly, and documentation that overstated gate health has been corrected.

Key documents: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md). No repository file was changed.
