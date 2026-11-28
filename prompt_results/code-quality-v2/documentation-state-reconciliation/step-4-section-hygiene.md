# Step 4 — Section hygiene

`node_modules/.bin/lat check` passed with exit 0 on 2026-11-28, which enforces the leading-paragraph rule (≤250 chars, before child headings) across the graph. No empty-heading violation was detected. [runtime-probed]

No new section is proposed: the D-03 rewrite in [step-3-rewrite-stale-claims.md](step-3-rewrite-stale-claims.md) shortens existing paragraphs only. If the rewrite removes all content from a heading, that heading should be removed in the same pass to avoid creating an empty section. [source-verified]
