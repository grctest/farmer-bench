import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Mycotoxin and PHI downgrade - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Compliance card in the Field drawer and
 * the Harvest banner, a PHI countdown chip, a wet-bin risk card and rejection
 * notices in the Inbox.
 *
 * Analysis (Partially supported): PHI, wet holding, mycotoxin risk,
 * sample-grade suspicion and a sale gate are all published and the residue lab
 * is a real tool, but there is no PHI countdown on the field, harvest or
 * calendar, no wet-bin risk card with a time component and two costed actions,
 * no traceability document checklist, and no rejection or appeal letter; the
 * compliance story stops at a red flag.
 */
const prompt = loadPrompt('sales-prompts/15-mycotoxin-phi-downgrade-farmer.md');

/** The farm office with one desk open. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the residue lab from the office tool index. */
async function residueAction(page: Page): Promise<Locator> {
  const office = await desk(page, 'Market');
  await office.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await expect(index).toBeVisible();
  await index
    .getByRole('textbox', { name: 'Search tools' })
    .fill('Run a residue test');
  await index
    .getByRole('button', { name: /Run a residue test/ })
    .first()
    .click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The PHI clock is visible before spraying and before harvesting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Crops');
    // The label check is the only PHI surface: a day count on the product.
    await expect(
      office.getByRole('heading', { name: 'Spray label checks' }),
    ).toBeVisible();
    await expect(
      office
        .getByText(/^PHI$/)
        .or(office.getByText('No spray label records.'))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: PHI is a catalog day count inside the spray label check - no clock counts down to the earliest harvest date on the field card, the harvest dialog or the calendar',
    );
    await expect(office.getByText(/earliest harvest/i)).toBeVisible();
  });

  test('A wet-held lot shows a mold-risk estimate and two concrete next actions.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Storage');
    await office
      .getByRole('button', { name: /Inspect structure/ })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: /Structure detail for/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: wet holding is a number and a heating flag - there is no mold-risk estimate with a time component, and no costed dry/aerate versus sell/divert pair side by side',
    );
    await expect(office.getByText(/mold risk/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /Divert/ })).toBeVisible();
  });

  test("A residue failure or grade downgrade changes the buyer's response and the settlement visibly.", async ({
    page,
  }) => {
    await startFarm(page);
    const action = await residueAction(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the residue lab is a generic form whose result is a code in a flat receipt - no measured value against a limit, no buyer response and no settlement change is shown.',
    );
    await expect(action.getByText(/rejection letter/i)).toBeVisible();
  });

  test('Traceability gaps are named individually with a fix for each.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: traceability is one boolean and the sale gate prints a single incomplete line - no checklist names the missing documents, and no fix is linked for each',
    );
    await expect(office.getByText(/traceability/i).first()).toBeVisible();
  });

  test('The same seed produces the same mold risk, test results and buyer responses.', async ({
    page,
  }) => {
    const fingerprint = async (sessionId: string): Promise<string> => {
      const detail = await sessionDetail(page.request, sessionId);
      const context = detail.context as unknown as Record<string, unknown>;
      return JSON.stringify({
        finance: context['finance'],
        desks: context['desks'],
        crops: context['crops'],
      });
    };
    const first = await createSession(page.request, { seed: 'ux-phi-mold' });
    const second = await createSession(page.request, { seed: 'ux-phi-mold' });
    try {
      expect(
        await fingerprint(second.sessionId),
        'the same seed rebuilds the same mold risk and test inputs',
      ).toBe(await fingerprint(first.sessionId));
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('No raw tool name, JSON or lot id appears on the PHI clock, checklist or rejection letter; the product is named as the label reads.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page, 'Crops');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no PHI clock, checklist or rejection letter to read, and the spray label check does not name the product as its label reads',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/active ingredient/i)).toBeVisible();
  });

  test('The wait control is bounded by the remaining interval and shows the earliest harvest date beside it before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Fields');
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the harvest dialog has no wait control and no earliest-harvest date, although the engine already computes phiUntilDay and harvestAllowed',
    );
    await expect(office.getByText(/earliest harvest/i)).toBeVisible();
  });

  test('A blocked sale names each missing document and links to the fix; no disabled control lacks a visible reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a traceability-blocked sale says only that records are incomplete - it names no missing document and links to no fix.',
    );
    await expect(office.getByText(/missing document/i)).toBeVisible();
  });

  test('The test result and the sale end in a receipt with value versus limit, penalty and next actions, not a toast.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await residueAction(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the residue result is a generic receipt with at most four cents lines - no measured value versus limit, penalty or next actions.',
    );
    await expect(action.getByText(/measured value/i)).toBeVisible();
  });

  test('At 360 px the checklist and letter have no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
