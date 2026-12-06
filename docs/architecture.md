# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision:
- Logic tier decision:
- Data tier decision:
- Activity tracking approach:
- Team management approach:
- Leaderboard approach:
- Workout suggestions approach:

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
- API command: `npm run test:api --prefix octofit-tracker/backend`
- Frontend command: `npm test --prefix octofit-tracker/frontend`
- Backend build command: `npm run build --prefix octofit-tracker/backend`
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`

## Tier boundaries

- **Presentation:** React 19/Vite routes and components under `frontend/src/`. Browser requests use relative `/api` URLs; `client.ts` constructs and executes them. Vite runs on port `5173`.
- **Logic:** Express/TypeScript routes and services under `backend/src/`. `/api/*` behavior runs on port `8000`; invalid requests should return deliberate `4xx` responses.
- **Data:** Mongoose schemas and seed logic under `backend/src/models/` and `seed.ts`. MongoDB runs on port `27017`.

The tiers remain separated: presentation owns loading/error/empty UI, logic owns validation and calculations, and data owns persistence/constraints. Authentication is intentionally excluded.

## Current failing tests

- **Data contract:** 4/5 failing. `data.contract.test.ts` reports missing required validation for:
  - User name, email, and fitness goal
  - Team name and mascot
  - Activity type, user, team, minutes, points, and date
  - Workout focus, minutes, and difficulty
- **API contract:** 4/4 failing in `api.contract.test.ts`:
  - Activity and team creation return `501`
  - Leaderboard returns no entries
  - Workout suggestions omit personalization reasons
- **Frontend contract:** 15/15 failing in `app.contract.test.tsx`. All four pages remain at `CapabilityCard.tsx`’s “Implementation pending” state, so loading, success, empty, and error states are absent.
- **Exercise validation:** currently red across exercise metadata/workflows, chiefly missing `.github/steps/2-step.md`, README badge configuration, workflow pins/gates, and protected-contract declarations.
- **Backend build:** passes.
- **Frontend build:** passes.

## Smallest safe implementation order

1. Add Mongoose required/default constraints in the four model files, then rerun `test:data`.
2. Verify and retain the existing idempotent seed behavior.
3. Implement team and activity service validation first, including valid ObjectIds and existing user/team references.
4. Implement leaderboard aggregation.
5. Implement personalized workout selection and deliberate `404` handling.
6. Implement frontend loading, success, empty, and error states using `client.ts`.
7. Run API tests, frontend tests, then both build commands.

This follows the dependency chain from `architecture.md`: data → logic/API → presentation.
