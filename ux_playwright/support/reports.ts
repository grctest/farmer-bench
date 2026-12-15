import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * One analysis report from `gameplay_ux_reports/<category>/<name>.md`.
 *
 * The reports are the deep analysis of each prompt against the dashboard:
 * a verdict, a requirement-by-requirement support table with file:line
 * evidence, the concrete gaps, and the proposed UX. Specs use them as their
 * primary design input; the verdict is quoted in each spec's JSDoc header.
 */
export interface GameplayReport {
  /** Path relative to the repo root. */
  readonly sourcePath: string;
  /** Report title without the ` - gameplay UX analysis` suffix. */
  readonly title: string;
  /** One of the four verdict kinds, as published. */
  readonly verdictKind:
    | 'Supported'
    | 'Partially supported'
    | 'Not supported'
    | 'Needs core work';
  /** The full verdict paragraph, joined to one line. */
  readonly verdict: string;
  /** `file:line` (or `file:line-line`) evidence references, unique, in order. */
  readonly evidenceRefs: readonly string[];
  /** The bullets under `## Gaps`, one per gap. */
  readonly gaps: readonly string[];
}

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');

const VERDICT_KINDS = [
  'Needs core work',
  'Partially supported',
  'Not supported',
  'Supported',
] as const;

/** Parse one report. Pure, so it is checked against real report files. */
export function parseGameplayReport(
  markdown: string,
  sourcePath: string,
): GameplayReport {
  const lines = markdown.split(/\r\n|\r|\n/);
  const first = lines[0] ?? '';
  const title = first
    .replace(/^# /, '')
    .replace(/ - gameplay UX analysis$/, '')
    .trim();
  const verdict: string[] = [];
  const gaps: string[] = [];
  let section: 'none' | 'verdict' | 'gaps' = 'none';
  for (const line of lines) {
    if (line.startsWith('## ')) {
      if (line.startsWith('## Verdict')) section = 'verdict';
      else if (line.startsWith('## Gaps')) section = 'gaps';
      else section = 'none';
      continue;
    }
    if (section === 'verdict' && line.trim().length > 0) {
      verdict.push(line.trim());
    }
    if (section === 'gaps') {
      const match = line.match(/^- (.*)$/);
      if (match?.[1] !== undefined) gaps.push(match[1].trim());
    }
  }
  const verdictText = verdict.join(' ');
  const verdictKind =
    VERDICT_KINDS.find((kind) => verdictText.startsWith(kind)) ??
    'Partially supported';
  const evidenceRefs = [
    ...new Set(
      markdown.match(/[A-Za-z0-9_./-]+\.(?:tsx?|astro|json|css):\d+(?:-\d+)?/g) ??
        [],
    ),
  ];
  return { sourcePath, title, verdictKind, verdict: verdictText, evidenceRefs, gaps };
}

/** Read and parse one report by its path under `gameplay_ux_reports/`. */
export function loadReport(relativePath: string): GameplayReport {
  const sourcePath = `gameplay_ux_reports/${relativePath}`;
  const markdown = readFileSync(`${repoRoot}/${sourcePath}`, 'utf8');
  return parseGameplayReport(markdown, sourcePath);
}

/** One sentence of the verdict, for a spec header. */
export function verdictSummary(report: GameplayReport): string {
  const [first] = report.verdict.split(/(?<=[.!?])\s/);
  return first ?? report.verdict;
}
