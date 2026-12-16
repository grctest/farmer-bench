import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Biogas digester - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Biogas" card under Diversify with a
 * locked requirements checklist; a digester card with feedstock and revenue;
 * an annual settlement ticket; a digestate planner.
 *
 * Analysis (Partially supported): a "Build a digester" chore, the engine's
 * requirement gates and a buried annual-revenue readout exist, but there is no
 * digester card, feedstock gauge, digestate planner or revenue ticket, and the
 * digester credit is invisible unless the farm also exports power.
 *
 * Results (prompt_results/agent-sales-readiness-v2/55-biogas-revenue-farmer):
 * works with findings; findings 0 high, 2 medium, 4 low - the digester does not
 * consume manure and digestate double-counts the nutrient stream (F1), the
 * settlement reports flat cash the ledger does not support (F2), the herd and
 * power gates apply only at construction (F3), caller price args are silently
 * ignored (F4), observation exposes only a digester count (F5) and the export
 * hint is offered to a digester-only farm (F6); the loop itself is real.
 */
const prompt = loadPrompt('sales-prompts/55-biogas-revenue-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see why the digester is locked and what unlocks it.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'digester');
    // The build is a real action, but the dialog opens with no requirement
    // checklist - the gate is only discovered on submit.
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // The refusal headline is the raw-code fallback, not a sentence with the numbers.
    await expect(action.getByText(/Scale not met/i)).toBeVisible();
    // Engine authority (results stage 2): the 100-head gate is refused with
    // the current and required head, and nothing is built or charged.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const cashBefore =
        (await sessionDetail(request, sessionId)).context?.finance?.cashCents ??
        0;
      const refused = await submitTurn(request, sessionId, [
        { name: 'build_digester', args: {} },
      ]);
      expect(refused.ok, 'a herd below the gate cannot build').toBe(false);
      expect(refused.code).toBe('SCALE_NOT_MET');
      const details = (refused.results[0]?.details ?? {}) as {
        readonly requiredHead?: number;
        readonly currentHead?: number;
      };
      expect(details.requiredHead, 'the gate is 100 head').toBe(100);
      expect(details.currentHead, 'the starting herd is 60 head').toBe(60);
      expect(
        (await sessionDetail(request, sessionId)).context?.finance
          ?.cashCents ?? 0,
        'a refused build charges no capital',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: SCALE_NOT_MET has no player sentence and the useful numbers (herd versus the 100-head gate, power state, capital) live only in detail rows - there is no locked checklist with a fix link',
    );
    await expect(action.getByText(/of 100/i)).toBeVisible();
  });

  test('Building requires the gates and shows capital, revenue and payback before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await action.getByRole('button', { name: 'Review' }).click();
    // The generic review shows a dry-run envelope only.
    await expect(action.getByText(/capital/i)).toHaveCount(0);
    await expect(action.getByText(/payback/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no curated digester summary - capital $20,000, annual revenue, simple payback and digestate value are engine constants never shown before Confirm',
    );
    await expect(action.getByText(/capital/i)).toBeVisible();
    await expect(action.getByText(/payback/i)).toBeVisible();
  });

  test('Annual revenue lands in cash with a ticket tied to the digester.', async ({
    page,
  }) => {
    await startFarm(page);
    // settle_biogas_revenue has no catalog entry, so there is no verb to open.
    await expect(
      page.getByRole('button', { name: /settle biogas|settle revenue/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: settle_biogas_revenue is an engine tool with no catalog definition - no action, no ticket with the year, revenue, cash delta and cumulative total',
    );
    await expect(
      page.getByRole('button', { name: /settle biogas|settle revenue/i }),
    ).toBeVisible();
  });

  test('Digestate application changes field nutrients and is visible afterward.', async ({
    page,
  }) => {
    await startFarm(page);
    // apply_digestate has no catalog entry and no field picker.
    await expect(
      page.getByRole('button', { name: /apply digestate/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: apply_digestate is not in the catalog, takes a free fieldId, and no field nutrient card shows the N-P-K credit afterward',
    );
    await expect(
      page.getByRole('button', { name: /apply digestate/i }),
    ).toBeVisible();
  });

  test('The project card tracks cumulative revenue against capital.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // At most a constant annual revenue in the export block; no cumulative.
    await expect(
      office.getByText(/Digester annual revenue|No energy installations reported/).first(),
    ).toBeVisible();
    await expect(office.getByText(/cumulative/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: nothing tracks cumulative revenue against capital - the observation publishes only a count and a constant annual revenue, with no installed day, condition or cumulative total',
    );
    await expect(office.getByText(/cumulative/i)).toBeVisible();
  });

  test('A locked or failed build leaves the farm unchanged and names the blocker.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // The refusal leaves the farm unchanged (engine) but the headline is generic.
    await expect(action.getByText(/Scale not met/i)).toBeVisible();
    test.fail(
      true,
      'gap: the refusal names the code but not the blocker in words with its fix - the fallback headline hides "you have N head, 100 needed" and the buy_livestock enabling tool',
    );
    await expect(action.getByText(/head|herd/i).first()).toBeVisible();
  });

  test('The herd-size dependency is visible, not hidden.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'digester');
    // Nothing in the form or dock says a herd feeds the digester.
    await expect(action.getByText(/herd|head of cattle|cows/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the herd-size gate (100 head) is engine-only - the chore chip and the dialog never show the herd count or the requirement',
    );
    await expect(action.getByText(/herd|head of cattle|cows/i).first()).toBeVisible();
  });

  test('No site, field or tool id appears on the biogas card or planner; sites and fields are picked from named lists.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The digestate lot is only a row among inventory lots, and ids print.
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: there is no biogas card or planner to name things; the digestate lot is one raw inventory row and apply_digestate takes a free fieldId instead of a named field list',
    );
    await noEngineIds(page);
  });

  test('Manure amount and digestate rate are bounded, unit-labelled and show the available capacity beside them.', async ({
    page,
  }) => {
    await startFarm(page);
    // No digestate application surface exists to carry a bounded rate.
    await expect(page.getByLabel(/digestate/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no digestate planner - no bounded lbs/acre rate, no live N-P-K preview and no remaining-capacity readout beside it',
    );
    await expect(page.getByLabel(/digestate/i)).toBeVisible();
  });

  test('The build Review shows capital, revenue estimate, payback, feedstock assumption and cash after before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/feedstock/i)).toHaveCount(0);
    await expect(action.getByText(/cash after/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the Review is a generic dry-run - no capital, revenue estimate, payback, feedstock assumption or cash-after block',
    );
    await expect(action.getByText(/feedstock/i)).toBeVisible();
    await expect(action.getByText(/cash after/i)).toBeVisible();
  });

  test('The build and each annual settlement end in an in-dialog receipt that reconciles to the project card.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // The receipt is the generic refusal/outcome, with no project lines.
    await expect(action.getByText(/Receipt|Scale not met/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt keeps four cents lines and reconciles to no project card - there is no cumulative total, payback restatement or "View project"',
    );
    await expect(page.getByRole('button', { name: /view project/i })).toBeVisible();
  });

  test('The planner is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: there is no digestate planner or priced build checklist to keyboard through - only the generic build form exists',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
