import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Recurring florist contracts - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Contracts" inbox card with offers, an
 * active Contract detail screen, and deadlines surfaced as suggestion cards.
 */
const prompt = loadPrompt('sales-prompts/62-flower-specialty-contract-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can read an offer, sign, book a slot and deliver without reading JSON or a tool name.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no florist contract offer, sign dialog, slot calendar or deliver action; only a generic marketing-contract book exists',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /sign/i }).first()).toBeVisible();
    await expect(office.getByText(/slot calendar/i)).toBeVisible();
  });

  test('The premium and shortfall penalty are shown before signing.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no offer card shows a premium badge or a per-unit shortfall penalty before signing',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/shortfall/i)).toBeVisible();
  });

  test('Required documents and variety identity are visible on the contract and on the delivery lot.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no document checklist or contracted-variety badge on a contract or delivery lot',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/required documents/i)).toBeVisible();
  });

  test('A wrong-variety or missing-document delivery is refused with the enabling action.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no delivery flow exists, so a refusal cannot name "Choose a matching lot" or "File document".',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/choose a matching lot/i)).toBeVisible();
  });

  test('A missed slot posts a visible shortfall charge and appears in the journal.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no slot calendar or shortfall meter, so a missed slot and its charge are not surfaced',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/shortfall charge/i)).toBeVisible();
  });

  test('The contract can be cancelled with a penalty preview.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no cancel-contract action with a penalty preview',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/penalty preview|penalty/i).first()).toBeVisible();
  });

  test('Settlement results can be inspected from the contract screen.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no contract screen lists settlement results or links each to its detail',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/settlement/i).first()).toBeVisible();
  });

  test('A refused delivery leaves cash and inventory unchanged.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no delivery action, so no refusal can prove unchanged cash and inventory',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/nothing changed/i)).toBeVisible();
  });

  test('No raw tool name, JSON or contract id appears on the offer or delivery screens; the offer is named by florist and terms.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: contract records print raw ids in monospace and the offer is not named by florist and terms',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('Every field is bounded and defaulted: the start day is a picker of open days, quantity is capped by the reserved lot, and premium and shortfall are unit-labelled currency figures.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no start-day picker, capped quantity or currency-labelled premium/shortfall fields are rendered',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/start day/i)).toBeVisible();
  });

  test('Current state sits beside each choice: spot price next to the contract price, documents filed or missing, and the next due slot.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no spot-versus-contract comparison, document status or next-due-slot readout',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/spot/i)).toBeVisible();
    await expect(office.getByText(/next due slot/i)).toBeVisible();
  });

  test('Signing and delivering end in an in-dialog receipt showing the premium or shortfall and the next obligation.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: signing/delivery receipts do not show premium or shortfall and the next obligation',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/next obligation/i)).toBeVisible();
  });

  test('A 360 px render of the contract detail and dialogs has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no contract detail screen or dialogs; only the marketing contract book exists',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/contract detail/i)).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
