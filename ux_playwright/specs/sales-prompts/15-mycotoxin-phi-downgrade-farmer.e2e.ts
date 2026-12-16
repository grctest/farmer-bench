import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type TurnResultView,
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
 *
 * Results (prompt_results/agent-sales-readiness-v2/15-mycotoxin-phi-downgrade-farmer):
 * Ready with defects; findings 2 medium, 3 low - PHI is priced on whole-field
 * harvest but hard-blocks zoned harvest (F-15-01), a residue-failed lot has no
 * cure or disposal path (F-15-02), the mycotoxin cap skips products without a
 * test-weight band (F-15-03), traceability is advisory for grain (F-15-04) and
 * residue results persist before the sale is accepted (F-15-05).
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

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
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
      'gap: PHI is a catalog day count inside the spray label check - no clock counts down to the earliest harvest date on the field card, the harvest dialog or the calendar; F-15-01 also prices a PHI breach on whole-field harvest while zoned harvest is hard-blocked',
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
    // Engine authority (stage 3): wet holding has a published time window -
    // corn can be held 24-48 h at 15-20 C - and it grows the mycotoxin risk
    // that caps a lot at sample grade (threshold 50).
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const held = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_storage',
          args: {
            action: 'estimate',
            cropId: 'corn',
            bushels: 1000,
            moisturePct: 20,
            temperatureC: 20,
          },
        },
      ]);
      const window = detailsOf(held)['wetHoldingWindow'] as
        | { status: string; minSafeHours: number; maxSafeHours: number }
        | undefined;
      expect(window?.status, 'the holding window is provisional').toBe(
        'provisional',
      );
      expect(window?.minSafeHours, 'corn holds at least 24 h').toBe(24);
      expect(window?.maxSafeHours, 'corn holds at most 48 h').toBe(48);
    } finally {
      await stopSession(page.request, sessionId);
    }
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
    // Engine authority (stage 4, stage 6): a downgrade is priced by the shared
    // table (sample 0.15) and the residue lab is a real, fee-charging tool.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const context = await turnContext(page.request, sessionId);
      expect(
        (context.tools ?? []).some((tool) => tool.name === 'run_residue_test'),
        'the residue lab is an exposed tool',
      ).toBe(true);
      const schedule = await submitTurn(page.request, sessionId, [
        { name: 'get_quality_schedule', args: { crop: 'corn' } },
      ]);
      const discounts = detailsOf(schedule)['gradeDiscounts'] as Record<
        string,
        number
      >;
      expect(discounts['sample'], 'a sample-grade lot pays 15% less').toBe(
        0.15,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the residue lab is a generic form whose result is a code in a flat receipt - no measured value against a limit, no buyer response and no settlement change is shown; F-15-02 leaves a failed lot with no cure or disposal path',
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
      'gap: traceability is one boolean and the sale gate prints a single incomplete line - no checklist names the missing documents, and no fix is linked for each; F-15-04 also keeps traceability advisory on grain sales while livestock and processing are hard-gated',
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
      'gap: the residue result is a generic receipt with at most four cents lines - no measured value versus limit, penalty or next actions; F-15-05 can also stamp a failed result on a lot whose sale never completed',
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
