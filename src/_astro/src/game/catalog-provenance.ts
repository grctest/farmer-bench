/** Catalog provenance wording for the AI cockpit. */

export interface CatalogProvenanceInput {
  readonly contentHash?: string;
  readonly counts?: {
    readonly tools?: number;
    readonly domains?: number;
    readonly crops?: number;
    readonly products?: number;
    readonly machines?: number;
  };
}

export function catalogProvenanceLine(
  input: CatalogProvenanceInput | undefined,
): string | undefined {
  if (input === undefined) return undefined;
  const counts = input.counts ?? {};
  const parts: string[] = [];
  if (counts.tools !== undefined) parts.push(`${counts.tools} tools`);
  if (counts.domains !== undefined) parts.push(`${counts.domains} domains`);
  if (counts.crops !== undefined) parts.push(`${counts.crops} crops`);
  if (counts.products !== undefined) parts.push(`${counts.products} products`);
  if (counts.machines !== undefined) parts.push(`${counts.machines} machines`);
  const hash =
    typeof input.contentHash === 'string' && input.contentHash.length > 0
      ? `hash ${input.contentHash.slice(0, 12)}…`
      : undefined;
  const pieces = [hash, ...parts].filter(
    (piece): piece is string => piece !== undefined,
  );
  return pieces.length === 0 ? undefined : pieces.join(' · ');
}
