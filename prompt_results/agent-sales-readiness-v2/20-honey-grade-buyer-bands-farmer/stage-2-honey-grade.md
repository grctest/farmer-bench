# Stage 2 — Honey grade

Design intent: `honeyGrade` must mutate onto a sellable lot and change price.

Current source: `honeyGrade` is defined at `engine/apiary-quality.ts:123`; live callers at `apiary-quality.ts:242,319,650` and `tools/livestock/registry-apiary-harvest.ts:226`. The grade is stored on colonies/lots (`bees.ts:1334 honeyGrade: stored.grade`) and is read at sale by `honeyQualityMultiplier` (`registry-livestock-sales.ts:192-210`, called `:511`) and by `gradeMultiplier` on product lots (`registry-apiary-harvest.ts:247,250,267`). Runtime probe: `gradeMultiplier('A')=1`, `('B')=0.9`, `('C')=0.72`, `('processing')=0.4`.

Verdict: **works.** A downgraded honey lot pays less in real cash. [source-verified + runtime-probed]
