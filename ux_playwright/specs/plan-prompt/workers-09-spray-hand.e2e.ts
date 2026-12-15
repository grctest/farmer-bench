import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type CallSpec,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Spray hand - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Spray day planner, the worker card with
 * certification badges, the weather and hive cards, neighbour buffer warnings,
 * and the spray journal.
 *
 * Analysis (Partially supported): the spray specialty, both certificate exams,
 * the PPE gate, the label constraint engine, a drift-risk tool and a
 * sprayer-care card all exist, but no surface joins them into a spray day
 * planner, the Pest triage wizard shows neither certification, buffer nor PPE,
 * and a drift complaint is only a count on the neighbours desk.
 */
const prompt = loadPrompt('plan-prompt/workers-09-spray-hand.md');

/** Open the Farm office on the Pest desk. */
async function openPests(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Pests');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Pest & scouting records')).toBeVisible();
  return office;
}

/**
 * Submit one turn through the API and wait for it to settle. The turn
 * endpoint answers before the engine finishes, so the next turn id is the
 * signal that the receipt exists.
 */
async function submitAndSettle(
  page: Page,
  sessionId: string,
  calls: readonly CallSpec[],
): Promise<{ readonly ok?: boolean; readonly code?: string }> {
  const before = await turnContext(page.request, sessionId);
  await submitTurn(page.request, sessionId, calls);
  await expect
    .poll(async () => (await turnContext(page.request, sessionId)).turnId, {
      timeout: 30_000,
    })
    .not.toBe(before.turnId);
  const detail = await sessionDetail(page.request, sessionId);
  const inbox = (detail.inbox ?? []) as readonly {
    readonly ok?: boolean;
    readonly code?: string;
  }[];
  return inbox[inbox.length - 1] ?? {};
}

/** Inventory as published in the raw turn context, for rollback checks. */
function inventoryJson(detail: { readonly context?: unknown }): string {
  const context = detail.context as { readonly inventory?: unknown };
  return JSON.stringify(context.inventory ?? {});
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can certify a hand and send a compliant spray without reading JSON.', async ({
    page,
  }) => {
    const office = await openPests(page);
    // The certification ledger is the only certification surface today.
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: there is no certification flow or compliant spray pass from a planner - the pieces live apart (Pest desk, People desk, sprayer card, drift tool) and nothing joins them',
    );
    await expect(office.getByText(/Applicator certificate/)).toBeVisible();
  });

  test('Both certificates are required and the missing one is named before the order can bind.', async ({
    page,
  }) => {
    const office = await openPests(page);
    test.fail(
      true,
      'gap: no worker holds a certificate, and the engine refusal (PPE_REQUIRED / licensed applicator) is a tool error, not a planner row naming the missing applicator or WPS handler certificate',
    );
    await expect(office.getByText(/WPS handler/)).toBeVisible();
  });

  test('The label card states rate, pre-harvest, re-entry, plant-back and buffer in plain language.', async ({
    page,
  }) => {
    const office = await openPests(page);
    await expect(office.getByText('Crop protection labels')).toBeVisible();
    for (const label of ['Max rate', 'PHI', 'REI', 'Buffer']) {
      await expect(office.getByText(label, { exact: true })).toBeVisible();
    }
    // It is honest that these are magnitudes, not a settlement input.
    await expect(office.getByText('provisional magnitudes')).toBeVisible();
    await expect(
      office.getByText(/not a settlement input/i),
    ).toBeVisible();
  });

  test('Wind, neighbours, hives and calibration are visible before the player confirms.', async ({
    page,
  }) => {
    const office = await openPests(page);
    // The label card publishes the wind cap...
    await expect(office.getByText('Wind cap')).toBeVisible();
    test.fail(
      true,
      'gap: the label card lists magnitudes only - no live wind with direction, no downwind neighbour with distance, no hive marker and no calibration state is shown before confirming a spray',
    );
    await expect(office.getByText(/wind toward/i)).toBeVisible();
    await expect(office.getByText(/calibrat/i).first()).toBeVisible();
  });

  test('A drift event produces a visible complaint and a repair path, not a log line.', async ({
    page,
  }) => {
    const office = await openPests(page);
    test.fail(
      true,
      'gap: a complaint is a count on the neighbours desk with a generic respond tool - no complaint card names the spray, its standing loss or a repair path',
    );
    await expect(office.getByText(/drift complaint/i)).toBeVisible();
  });

  test('A refused spray consumes no chemical and mints no crop quality.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const inventoryBefore = inventoryJson(before);
      const outcome = await submitAndSettle(page, sessionId, [
        {
          name: 'spray_field',
          args: { field_id: 'F-999', product_id: 'glyphosate', rate_l_ac: 1 },
        },
      ]);
      expect(outcome.ok, 'the spray is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(after.context?.finance?.cashCents ?? 0).toBe(cashBefore);
      expect(
        inventoryJson(after),
        'no chemical is consumed by a refused spray',
      ).toBe(inventoryBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('Exam cost, attempts, cooldown and result are all shown.', async ({
    page,
  }) => {
    const office = await openPests(page);
    test.fail(
      true,
      'gap: no exam surface shows cost, chance, attempts, cooldown and result together - the pass chance is never shown before paying',
    );
    await expect(office.getByText(/attempts left/i)).toBeVisible();
  });

  test('Rate and buffer are bounded, unit-labelled and defaulted from the label; PPE must be confirmed before `Confirm`, with the unchecked item named.', async ({
    page,
  }) => {
    const office = await openPests(page);
    await expect(office.getByText('Max rate')).toBeVisible();
    test.fail(
      true,
      'gap: no spray form on this desk has a bounded rate or buffer defaulted from the label, and no PPE checklist gates the confirm button with the unchecked item named',
    );
    await expect(office.getByText(/PPE/)).toBeVisible();
  });

  test('The expected benefit is labelled `estimate`, and the spray receipt shows the settled pressure delta and the re-entry chip.', async ({
    page,
  }) => {
    const office = await openPests(page);
    test.fail(
      true,
      'gap: no spray preview or receipt exists with an estimate label, a settled pressure delta or a re-entry chip - REI appears only in the label card and glossary',
    );
    await expect(office.getByText(/re-entry/i)).toBeVisible();
  });

  test('A blocked spray never sits behind a disabled button without its reason and fix link on the face.', async ({
    page,
  }) => {
    const office = await openPests(page);
    test.fail(
      true,
      'gap: action buttons carry their disabled reason only in a title tooltip - no gate summary states the first blocker in text with a fix link',
    );
    await expect(office.getByText(/gate summary/i)).toBeVisible();
  });

  test('The planner is axe clean, keyboard-complete with focus trapped and returned, and overflow-free at 360 px.', async ({
    page,
  }) => {
    await openPests(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no spray planner dialog to open, trap focus in or return focus from',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('region', { name: /Spray day planner/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: one certificate blocks the order, wind toward a neighbour requires notify or wait, and a refused spray consumes no chemical.', async ({
    page,
  }) => {
    const office = await openPests(page);
    test.fail(
      true,
      'gap: no certificate gate or wind-toward-neighbour notice exists to observe; only the refusal path is reachable',
    );
    await expect(office.getByText(/requires notify or wait/i)).toBeVisible();
  });
});
