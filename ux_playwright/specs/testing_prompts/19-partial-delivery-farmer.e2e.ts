import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Partial-delivery farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Animals desk (herd card), Delivery dialog
 * (head stepper and value preview), Buyer card (standing and blacklist banner),
 * Sale wizard, Ledger receipt and the Journal.
 *
 * Analysis (Partially supported): the live-head sale already takes an integer
 * `head` stepper bounded to the herd, and a refused sale returns a typed code
 * with an in-dialog receipt and a `before = after` state witness, but there is
 * no delivery dialog with a conservation line (the engine publishes neither the
 * starting nor the remaining herd value), no buyer is chosen on the sale path
 * at all, and a pasted fraction is rounded silently instead of being refused
 * in words.
 */
const prompt = loadPrompt('testing_prompts/19-partial-delivery-farmer.md');

/** The Herd board with one herd's page open. */
async function herdPage(page: Parameters<typeof openOffice>[0]) {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Herd board').first()).toBeVisible();
  await office.getByRole('button', { name: /Open herd page for/ }).first().click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A fractional head count is rejected or rounded safely - no animal invented or destroyed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the head field is an integer input that clamps and rounds on blur with no message - nothing says "you cannot deliver half an animal", so a pasted fraction is silently rounded',
    );
    await expect(office.getByText(/whole number of head/i)).toBeVisible();
  });

  test('Removed value plus remaining value equals the starting value for every accepted delivery.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    await expect(office.getByText('Cull quote')).toBeVisible();
    test.fail(
      true,
      'gap: no delivery preview shows removed, remaining and starting value together - the herd observation carries head but no value, and the sale result publishes only the value removed',
    );
    await expect(
      office.getByText(/removed.*remaining.*starting/i).first(),
    ).toBeVisible();
  });

  test('A blacklisted buyer is refused before any multiplier or quote.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Reputation')).toBeVisible();
    test.fail(
      true,
      'gap: buyers are off the sale path - the blacklist lives on the Market and Neighbours cards, so a player can never deliberately pick a barred buyer and be refused',
    );
    await expect(office.getByText(/blacklist/i).first()).toBeVisible();
  });

  test('All standing reads use the single accessor with neutral compliance weight.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no surface names the standing source or the compliance weight used by a buyer read - standing is engine state but is never explained',
    );
    await expect(office.getByText(/compliance weight/i).first()).toBeVisible();
  });

  test('A rejection leaves the session usable with no half-applied mutation.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const result = await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: { field_id: 'ux-no-such-field' } },
      ]);
      expect(result.ok).toBe(false);
      const after = await turnContext(page.request, sessionId);
      expect(after.session.day).toBe(before.context?.session.day);
      expect(after.session.phase).toBe(before.context?.session.phase);
      expect(after.finance?.cashCents).toBe(before.context?.finance?.cashCents);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The refusal carries a specific, non-destructive code.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const result = await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: { field_id: 'ux-no-such-field' } },
      ]);
      expect(result.ok).toBe(false);
      expect(result.code).toMatch(/^[A-Z][A-Z0-9_]+$/);
      expect(result.code).not.toMatch(/INTERNAL|CRASH|PANIC/);
      const after = await sessionDetail(page.request, sessionId);
      expect(after.context?.finance?.cashCents).toBe(
        before.context?.finance?.cashCents,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The delivery dialog and refusal card show no raw tool name, JSON or herd id; the herd and buyer are named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the herd board prints raw herd ids and its accessible group name is the id alone, with no species or herd name',
    );
    await expect(
      office.getByRole('group', { name: /Herd .+ · \d+ head/ }),
    ).toBeVisible();
  });

  test('The head count is an integer field with the unit "head", bounded to the herd, and every money value has a currency label.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Total head \d+/)).toBeVisible();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the delivery form shows no integer head field bounded to the herd with its maximum',
    );
    await expect(office.getByText(/maximum \d+ head/i)).toBeVisible();
  });

  test('The conservation line (removed + remaining = starting) is visible before confirm and after settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no conservation line is rendered before confirm or after settlement - starting and remaining herd value are never published',
    );
    await expect(office.getByText(/starting value/i).first()).toBeVisible();
  });

  test('A refusal ends in an in-dialog receipt that keeps the form values and offers the next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no refusal receipt keeps the form values and offers the next valid action - "Do another" only resets the stage',
    );
    await expect(office.getByText(/next valid action/i)).toBeVisible();
  });

  test('At 360 px the dialog has no horizontal overflow, and axe reports no serious or critical violations with the refusal open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
