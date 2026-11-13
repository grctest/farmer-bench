/** Generates tool documentation from the registry schemas. */
import { mkdir, readdir, unlink } from 'node:fs/promises';
import {
  exportToolSchemas,
  listTools,
  TOOL_SCHEMA_VERSION,
} from '../src/farmbench/tools/registry.ts';

const tools = listTools();
const schemas = exportToolSchemas();
if (tools.length !== schemas.length) {
  throw new Error(
    `Tool registry/schema count mismatch: ${tools.length} tools, ${schemas.length} schemas`,
  );
}

const outputDirectory = 'docs/reference/tools';
await mkdir(outputDirectory, { recursive: true });

/** Pretty-printed JSON arrays are kept under the repo file-size limit. */
const MAX_JSON_LINES = 1_000;

function chunkSchemas<T>(entries: readonly T[]): T[][] {
  const chunks: T[][] = [];
  let current: T[] = [];
  let currentLines = 2;
  for (const entry of entries) {
    const entryLines = JSON.stringify(entry, null, 2).split('\n').length + 1;
    if (current.length > 0 && currentLines + entryLines > MAX_JSON_LINES) {
      chunks.push(current);
      current = [];
      currentLines = 2;
    }
    current.push(entry);
    currentLines += entryLines;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

const schemasByDomain = new Map<string, (typeof schemas)[number][]>();
const schemaLocations: { readonly domain: string; readonly index: number }[] =
  [];
for (const [index, tool] of tools.entries()) {
  const schema = schemas[index];
  if (schema === undefined) {
    throw new Error(`Missing schema for registered tool at index ${index}`);
  }
  const domainSchemas = schemasByDomain.get(tool.domain) ?? [];
  schemaLocations.push({ domain: tool.domain, index: domainSchemas.length });
  domainSchemas.push(schema);
  schemasByDomain.set(tool.domain, domainSchemas);
}

const files: string[] = [];
const locationByDomainIndex = new Map<
  string,
  { readonly file: string; readonly index: number }
>();
for (const [domain, domainSchemas] of schemasByDomain) {
  const baseName = domain.replaceAll('_', '-');
  const chunks = chunkSchemas(domainSchemas);
  let globalDomainIndex = 0;
  for (const [chunkIndex, chunk] of chunks.entries()) {
    const fileName =
      chunkIndex === 0
        ? `${baseName}.json`
        : `${baseName}-${chunkIndex + 1}.json`;
    const filePath = `tools/${fileName}`;
    if (files.includes(filePath)) {
      throw new Error(`Tool domain filename collision: ${fileName}`);
    }
    await Bun.write(
      `${outputDirectory}/${fileName}`,
      `${JSON.stringify(chunk, null, 2)}\n`,
    );
    files.push(filePath);
    for (const [index, _schema] of chunk.entries()) {
      locationByDomainIndex.set(`${domain}:${globalDomainIndex}`, {
        file: filePath,
        index,
      });
      globalDomainIndex += 1;
    }
  }
}

// Remove stale shards from an earlier, larger run (they are not in the manifest).
for (const fileName of await readdir(outputDirectory)) {
  if (!/-\d+\.json$/.test(fileName)) continue;
  if (files.includes(`tools/${fileName}`)) continue;
  await unlink(`${outputDirectory}/${fileName}`);
}

const manifest = {
  schemaVersion: 1,
  toolSchemaVersion: TOOL_SCHEMA_VERSION,
  toolCount: schemas.length,
  files,
  order: schemaLocations.map(({ domain, index }) => {
    const location = locationByDomainIndex.get(`${domain}:${index}`);
    if (location === undefined) {
      throw new Error(`Missing schema file for tool domain: ${domain}`);
    }
    return location;
  }),
};
await Bun.write(
  'docs/reference/tools.json',
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(
  `Wrote ${schemas.length} tool schemas across ${files.length} domain files`,
);
