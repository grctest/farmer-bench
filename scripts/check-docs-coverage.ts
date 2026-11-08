const sourceGlob = new Bun.Glob('src/farmbench/**/*.ts');

const violations: string[] = [];

/** True when a doc comment closes immediately above the export line. */
function hasDocComment(lines: readonly string[], exportLine: number): boolean {
  let cursor = exportLine - 1;
  while (cursor >= 0 && lines[cursor]?.trim() === '') {
    cursor -= 1;
  }
  return (lines[cursor]?.trim() ?? '').endsWith('*/');
}

/** Checks API doc-comment coverage across the shipped TypeScript surface. */
async function checkDocsCoverage(minCoveragePct: number): Promise<void> {
  let exported = 0;
  let documented = 0;
  let files = 0;
  for await (const path of sourceGlob.scan({ cwd: '.' })) {
    files += 1;
    const lines = (await Bun.file(path).text()).split('\n');
    lines.forEach((line, index) => {
      if (
        /^export\s+(async\s+)?(function|const|interface|type|class|enum|abstract\s+class)\b/.test(
          line.trim(),
        )
      ) {
        exported += 1;
        if (hasDocComment(lines, index)) documented += 1;
        else violations.push(`${path}:${index + 1} undocumented export`);
      }
    });
  }
  if (files === 0) {
    throw new Error('Docs coverage found no source files');
  }
  const coveragePct = exported === 0 ? 100 : (documented / exported) * 100;
  console.log(
    `API docs coverage ${coveragePct.toFixed(1)}% (${documented}/${exported} across ${files} files)`,
  );
  if (coveragePct < minCoveragePct) {
    const sample = violations.slice(0, 20);
    for (const violation of sample) {
      console.error(violation);
    }
    if (violations.length > sample.length) {
      console.error(`…and ${violations.length - sample.length} more`);
    }
    throw new Error(
      `API docs coverage ${coveragePct.toFixed(1)}% is below ${minCoveragePct}%`,
    );
  }
}

const minCoverage = Number.parseFloat(
  Bun.argv.find((arg) => arg.startsWith('--min='))?.slice('--min='.length) ??
    '60',
);
if (!Number.isFinite(minCoverage) || minCoverage < 0 || minCoverage > 100) {
  throw new Error('--min must be a percentage within 0-100');
}

await checkDocsCoverage(minCoverage);
console.log('Docs coverage passed.');

export {};
