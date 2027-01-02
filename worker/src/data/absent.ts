// Routes of the contract whose part this copy does not have (yet): they answer as an install without
// it does, so the app hides what it cannot offer.
import { Refused } from '../refused';
import { ok, type Route } from '../router';

const off = (why: string) => async () => {
  throw new Refused(503, why);
};
const noUpdating = async () => {
  throw new Refused(409, 'This copy updates itself. Every change is deployed for you.');
};
const noModel = off('No model is set up.');

export const absentRoutes: Route[] = [
  // Nothing to update from inside: every merge to main is deployed (decision 64).
  ['GET', '/api/update', async () => ok({ hosted: true, installed: false, pending: false })],
  ['POST', '/api/update/check', noUpdating],
  ['POST', '/api/update/apply', noUpdating],
  [
    'GET',
    '/api/assist',
    async () => ok({ configured: false, on: false, paused: false, spent_usd: 0, cap_usd: 0 }),
  ],
  ['POST', '/api/assist/read', noModel],
  ['POST', '/api/assist/interview', noModel],
];
