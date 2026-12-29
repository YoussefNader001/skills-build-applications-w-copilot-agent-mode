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

- Presentation tier decision: Keep React components focused on rendering and interaction; use the shared API client for HTTP calls, relative `/api` URLs, and response/error normalization. Route-specific components must show a loading status while a request is pending, a meaningful empty state when an array has no entries, and an accessible alert when the API fails.
- Logic tier decision: Express routes and services own request validation, user/team references, response status codes, and leaderboard/workout calculations. Invalid input, malformed IDs, unknown references, and unknown users are deliberate 4xx responses; only successful creates return `201`.
- Data tier decision: Mongoose models own field requirements and relationships. Users require a name, email, and fitness goal; teams require a name and mascot and default to an empty members array; activities require a user, team, type, minutes, points, and occurred date; workouts require a title, focus, minutes, and difficulty.
- Activity tracking approach: Validate that `userId` and `teamId` are well-formed, existing MongoDB IDs before saving. POST validates the payload, returns `400` for invalid input or missing required fields, computes positive points and `occurredAt`, and stores references plus submitted activity fields. Reject missing references and casts with a 4xx rather than allowing a server error.
- Team management approach: Validate `name` and `mascot`, reject a team without a name with `400`, default `members` to an empty array, and preserve submitted name and mascot. Store member ObjectIds and expose member IDs consistently in create and list responses.
- Leaderboard approach: Aggregate activity points by team, sort entries by descending `totalPoints`, assign a 1-based rank in sorted order, and return `teamName`, `totalPoints`, and `rank`.
- Workout suggestions approach: Find the seeded or created user by email. Match the user's fitness goal or recent activity type to workout focus, then return the best matching workout first. Include a human-readable `reason` that explains the match, such as recent running activity or endurance goal. Return a deliberate 4xx for an unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Verifies Mongoose required fields and validation, team member defaults and references, and representative idempotent seed data for users, teams, activities, and workouts. Failures indicate incomplete model schemas or seed behavior.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Verifies activity and team create/list behavior, 400/201 response handling, valid and malformed references, leaderboard ordering and ranks, and email-based workout suggestions with reasons. Failures indicate incomplete routes or logic.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Verifies route rendering, API data display, the shared API client, the Mona workout request, and accessible loading, empty, and error states. Failures indicate incomplete presentation components or fetch behavior.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Verifies the backend TypeScript implementation compiles independently of runtime test results.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Verifies the frontend TypeScript implementation and Vite production bundle compile successfully.
- Implementation order:
  1. Complete Mongoose models and required-field validation.
  2. Implement representative, idempotent seed data while preserving existing unrelated records.
  3. Run the data-tier test command and stop until it passes.
  4. Implement activity and team routes with deliberate 4xx/201 status handling.
  5. Implement leaderboard aggregation and workout suggestion matching with a reason.
  6. Run the API-tier test command and stop until it passes.
  7. Implement the shared frontend API client and route components with loading, empty, and error states.
  8. Run the frontend test command, then both build commands.
