/**
 * Seed-1 probe: the full information tool surface plus duplicate aliases.
 *
 * Run: bun probe-06-catalog-and-duplicates.seed1.ts
 */
import { listTools } from '../../../../../src/farmbench/tools/registry.ts';

const tools = listTools();
const infoish = tools
  .filter((t: any) =>
    /sensor|scout|trial|inform|subscri|forecast|marketing/i.test(t.name) ||
    /sensor|scout|trial|inform|subscri/i.test(t.description ?? ''),
  )
  .map((t: any) => ({
    name: t.name,
    action: t.action,
    domain: t.domain,
    phase: t.phase,
    description: (t.description ?? '').slice(0, 140),
  }));
const names = tools.map((t: any) => t.name);
const duplicates = names.filter((n: string, i: number) => names.indexOf(n) !== i);
console.log(
  JSON.stringify(
    {
      totalTools: tools.length,
      infoTools: infoish,
      duplicateNames: [...new Set(duplicates)],
    },
    null,
    2,
  ),
);
