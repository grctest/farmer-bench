import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Food bank (Milltown Food Bank) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Food Bank card in Neighbours, the Donate
 * action on eligible lots, the donation receipt in the journal and the
 * standing history.
 *
 * Analysis (Partially supported): a donation is a real, replay-safe engine
 * transfer with a standing gain and a daily intake cap, the food bank appears
 * as a counterparty with an intake badge and its donation history is readable,
 * and the generic irreversible donate form is reachable; but there is no
 * eligibility list, safety checklist, no-cash preview, "not a sale" receipt or
 * plain-language refusal.
 *
 * Results (prompt_results/entity-readiness/workers/food-bank): partially
 * functional; findings 0 high, 3 medium, 3 low; FB-M1 ignores the
 * schema-admitted productId alias, FB-M2 lets a donation consume haul or
 * crop-share reservations, and FB-M3 grows receipts to the 10,000-record
 * invariant ceiling.
 */
const prompt = loadPrompt('plan-prompt/workers-15-food-bank.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can donate an unsellable sound lot without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // The food bank is a real counterparty in the directory.
    await expect(
      office.getByPlaceholder('Search counterparties by id, kind, role or band…'),
    ).toBeVisible();
    await expect(office.getByText(/Food bank: accepts donations/i)).toBeVisible();
    // Engine authority (stage 1): the food bank is a donation outlet, never a
    // buyer, and the donate schema admits both `product` and `productId`.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const donated = await submitTurn(page.request, sessionId, [
        {
          name: 'donate',
          args: {
            neighbourId: 'neighbour-foodbank',
            productId: 'corn',
            quantity: 10,
            actingAs: 'owner',
          },
        },
      ]);
      expect(
        donated.ok,
        'the schema-admitted productId alias should donate the lot, not fall into the cash branch',
      ).toBe(true);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a produce donation moves no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no donation dialog or eligible-lot list - donate has no catalog entry or tailored fields and opens the generic schema form; the handler also ignores the productId alias (FB-M1)',
    );
    await expect(
      office.getByRole('button', { name: /^Donate/ }).first(),
    ).toBeVisible();
  });

  test('The preview clearly states that no cash is received.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Relationship board')).toBeVisible();
    test.fail(
      true,
      'gap: no preview says "No cash. +N standing. Lot removed." before commit - the form looks like any other spend or sale form',
    );
    await expect(office.getByText(/no cash/i).first()).toBeVisible();
  });

  test('An unsafe or untraceable lot is refused with a specific reason and a recovery action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(
      office.getByRole('heading', { name: 'Standing causes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: safety gates are invisible until refusal - residue hold, traceability, soundness and intake phase live in the engine and only their codes come back (RESIDUE_HOLD_ACTIVE, TRACEABILITY_INCOMPLETE, INTAKE_CAPACITY_EXCEEDED), with no recovery action beside the block',
    );
    await expect(
      office.getByText(/residue hold|trace record is incomplete/i).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /regrade|dispose|rebuild/i }).first(),
    ).toBeVisible();
  });

  test('A donation produces a durable receipt and a standing change.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Standing history exists as a mixed causes list.
    await expect(
      office.getByRole('heading', { name: 'Standing causes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: donation history is one cause row inside a mixed list - the transfer id (donation-<year>-<day>-<neighbour>-<sourceId>) and standing gain are in result details but never rendered as a durable donation receipt',
    );
    await expect(
      office.getByRole('region', { name: /donation receipt/i }),
    ).toBeVisible();
  });

  test('A donated lot cannot also be sold, and never appears as a receivable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Inventory' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no donated-lot state is surfaced, so the dashboard cannot show that the lot left inventory without a receivable; a lot reserved for a pending haul can still be donated (FB-M2)',
    );
    await expect(office.getByText(/donated, not for sale/i).first()).toBeVisible();
  });

  test('Intake capacity is visible and enforced.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Remaining intake is a header badge when the engine publishes it.
    const intake = office.getByText(/Intake .* units left/);
    const community = office.getByText(/Community .*\/100/);
    await expect(intake.or(community).first()).toBeVisible();
    test.fail(
      true,
      'gap: intake remaining is only a badge - there is no capacity meter, no "120 of 200 accepted today", no accepting state and no bound on the quantity field; the engine caps 1,000 units a day and refuses over-cap or out-of-window gifts as INTAKE_CAPACITY_EXCEEDED',
    );
    await expect(
      office.getByText(/of \d+ accepted today/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the donate dialog; the confirm button says Donate and names the outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no donate dialog, and no "Donate to Milltown Food Bank" confirm button - the generic form would submit for any irreversible tool',
    );
    await expect(
      office.getByRole('button', { name: /donate to milltown food bank/i }),
    ).toBeVisible();
  });

  test("Quantity is bounded by the lot and today's intake room, unit-labelled, and the standing preview is labelled as an estimate until the receipt posts.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Relationship board')).toBeVisible();
    test.fail(
      true,
      'gap: no donation quantity field, intake-room bound or standing estimate exists; the engine pays +8 standing for a product gift, capped by the 100-point donated pool (FB-L3 is silent once the pool is full)',
    );
    await expect(office.getByLabel(/quantity to donate/i)).toBeVisible();
    await expect(
      office.getByText(/standing.*estimate/i).first(),
    ).toBeVisible();
  });

  test('Every blocked safety chip names its gate in text and offers a recovery action; the lot is untouched on refusal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(
      office.getByRole('heading', { name: 'Standing causes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no safety chips are rendered, and a refusal exposes only a code with no recovery action beside it (the engine refusal is non-destructive and names an enabling tool)',
    );
    await expect(
      office.getByRole('button', { name: /regrade|dispose/i }).first(),
    ).toBeVisible();
  });

  test('The receipt renders in-dialog with the "not a sale" stamp and a "Donate another" action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Relationship board')).toBeVisible();
    test.fail(
      true,
      'gap: the receipt is the generic money-line receipt - nothing carries a "not a sale" stamp and there is no "Donate another"',
    );
    await expect(office.getByText(/not a sale/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Donate another' }),
    ).toBeVisible();
  });

  test('At 360 px the dialog does not overflow horizontally, axe is clean of serious/critical violations, and a test names the replay block.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: the replay block is engine-only (DUPLICATE_DONATION has no language.ts copy and the original receipt is never shown), so it cannot be exercised or named',
    );
    await expect(office.getByText(/already recorded|original receipt/i).first()).toBeVisible();
  });
});
