import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

// @lat: [[operator-dashboard#Web client#Components#Evidence Drawer]]
/** How a value reached the drawer: from the run, from a person, or nowhere. */
export type EvidenceProvenance =
  | 'produced by run'
  | 'supplied by hand'
  | 'not published';

export interface EvidenceRow {
  readonly label: string;
  readonly value: string;
  /** Tags a reading as measured, estimated or settled instead of blending them. */
  readonly basis?: 'measured' | 'estimated' | 'settled';
}

export interface EvidenceSection {
  readonly heading: string;
  readonly rows?: readonly EvidenceRow[];
  /** Free content when the evidence is a table or a receipt, not label/value. */
  readonly body?: ReactNode;
  readonly note?: string;
}

/**
 * One side sheet for every evidence surface: stacked sections, a provenance
 * chip, copyable ids one layer down and an honest unavailable row. Callers
 * pass only what the engine or run record published; the drawer never derives
 * a value of its own.
 */
export function EvidenceDrawer({
  open,
  onOpenChange,
  title,
  subtitle,
  provenance,
  sections,
  ids = [],
  unavailable,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly subtitle?: string;
  readonly provenance?: EvidenceProvenance;
  readonly sections: readonly EvidenceSection[];
  readonly ids?: readonly string[];
  readonly unavailable?: { readonly what: string; readonly reason: string };
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {subtitle === undefined ? null : (
            <SheetDescription>{subtitle}</SheetDescription>
          )}
          {provenance === undefined ? null : (
            <Badge
              variant={provenance === 'not published' ? 'outline' : 'secondary'}
              className="w-fit"
            >
              {provenance}
            </Badge>
          )}
        </SheetHeader>
        <div className="flex-1 space-y-4 overflow-auto px-6 pb-6">
          {sections.map((section) => (
            <section key={section.heading} className="space-y-1.5">
              <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {section.heading}
              </h3>
              {section.rows === undefined || section.rows.length === 0 ? null : (
                <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  {section.rows.map((row, index) => (
                    <div
                      key={`${row.label}-${index}`}
                      className="contents"
                    >
                      <dt className="text-muted-foreground">{row.label}</dt>
                      <dd className="flex items-baseline justify-end gap-1 text-right tabular-nums">
                        <span className="break-all">{row.value}</span>
                        {row.basis === undefined ? null : (
                          <span className="text-[10px] uppercase text-muted-foreground">
                            {row.basis}
                          </span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {section.body}
              {section.note === undefined ? null : (
                <p className="text-[11px] text-muted-foreground">
                  {section.note}
                </p>
              )}
            </section>
          ))}
          {unavailable === undefined ? null : (
            <section className="space-y-1 rounded border border-dashed px-2 py-1.5">
              <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Unavailable
              </h3>
              <p className="text-xs">
                <span className="font-medium">{unavailable.what}</span>{' '}
                <span className="text-muted-foreground">
                  - {unavailable.reason}
                </span>
              </p>
            </section>
          )}
          {ids.length === 0 ? null : (
            <section className="space-y-1">
              <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Ids
              </h3>
              <ul className="space-y-1">
                {ids.map((id) => (
                  <li
                    key={id}
                    className="flex items-center gap-2 rounded border px-2 py-1 font-mono text-xs"
                  >
                    <span className="min-w-0 flex-1 break-all">{id}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Copy id ${id}`}
                      onClick={() => {
                        void navigator.clipboard?.writeText(id);
                      }}
                    >
                      Copy
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
