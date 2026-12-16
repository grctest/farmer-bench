import { useEffect, useState } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
} from 'react-window';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  GLOSSARY,
  GLOSSARY_CATEGORIES,
  type GlossaryCategory,
  type GlossaryTerm,
  searchGlossary,
} from '@/game/glossary';
import { useFocusTrap } from '@/hooks/use-focus-trap';

// @lat: [[web-client#Web client#Components#Farm handbook dialog]]
/** Term lists longer than this window their rows; shorter ones stay in flow. */
const VIRTUALIZE_AT = 50;
const TERM_ROW_HEIGHT = 90;

type TermRowProps = { terms: readonly GlossaryTerm[] };

function TermRow({
  index,
  terms,
  style,
  ariaAttributes,
}: RowComponentProps<TermRowProps>) {
  const term = terms[index];
  if (term === undefined) return null;
  return (
    <div {...ariaAttributes} style={style} className="pb-2">
      <section aria-label={term.term} className="rounded border p-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <h3 className="text-sm font-medium">{term.term}</h3>
          <Badge variant="outline" className="capitalize">
            {term.category}
          </Badge>
          {term.aliases === undefined ? null : (
            <span className="text-[11px] text-muted-foreground">
              also {term.aliases.join(', ')}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {term.definition}
        </p>
      </section>
    </div>
  );
}

function termKey(index: number, data: TermRowProps): string {
  return data.terms[index]?.id ?? String(index);
}

export function GlossaryDialog({
  open,
  initialQuery = '',
  onClose,
}: {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open);
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<GlossaryCategory | undefined>();
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: TERM_ROW_HEIGHT,
    key: `${query}:${category ?? ''}`,
  });
  useEffect(() => {
    if (open) setQuery(initialQuery);
  }, [open, initialQuery]);
  if (!open) return null;
  const terms = searchGlossary(query, category);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Farm handbook"
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border bg-background p-4 shadow-xl"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Farm handbook</h2>
            <p className="text-sm text-muted-foreground">
              Plain-language definitions for the terms the farm uses.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="mt-3 space-y-2">
          <Input
            aria-label="Search the handbook"
            placeholder="Search basis, dockage, withdrawal, NAV…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              aria-pressed={category === undefined}
              onClick={() => setCategory(undefined)}
              className={`rounded border px-2 py-0.5 text-xs ${
                category === undefined
                  ? 'bg-foreground text-background'
                  : 'hover:bg-muted'
              }`}
            >
              All ({GLOSSARY.length})
            </button>
            {GLOSSARY_CATEGORIES.map((entry) => (
              <button
                key={entry}
                type="button"
                aria-pressed={category === entry}
                onClick={() =>
                  setCategory(category === entry ? undefined : entry)
                }
                className={`rounded border px-2 py-0.5 text-xs capitalize ${
                  category === entry
                    ? 'bg-foreground text-background'
                    : 'hover:bg-muted'
                }`}
              >
                {entry}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-auto pr-1">
          {terms.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No term matches "{query}".
            </p>
          ) : terms.length > VIRTUALIZE_AT ? (
            <List
              className="h-full"
              rowCount={terms.length}
              rowHeight={rowHeight}
              rowComponent={TermRow}
              rowProps={{ terms }}
              rowKey={termKey}
              defaultHeight={480}
              overscanCount={4}
            />
          ) : (
            terms.map((term) => (
              <section
                key={term.id}
                aria-label={term.term}
                className="rounded border p-2"
              >
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="text-sm font-medium">{term.term}</h3>
                  <Badge variant="outline" className="capitalize">
                    {term.category}
                  </Badge>
                  {term.aliases === undefined ? null : (
                    <span className="text-[11px] text-muted-foreground">
                      also {term.aliases.join(', ')}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {term.definition}
                </p>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
