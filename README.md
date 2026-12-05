This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

For the permission-menu database bootstrap and three-service local test, see
the [local runbook](../ai/context/local-development.md). Current business and
verification limits are in the [biz overview](../biz/current.md).

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Local webgame test

Keep the four repositories as siblings and follow the database/bootstrap
instructions in the [Go API README](../go-api/README.md#local-permission-menu-test).
The [runbook](../ai/context/local-development.md) also explains runtime config
versus migration `DB_URL`, JWT/Redis/ports and common errors.
For an existing database, preserve its users and data: inspect/backup it, then
apply the pending migrations with `make migrate-up DB_URL="$DB_URL"` from
`go-api/`. The current menu implementation requires migrations through 18.
Do not repeat the empty-database user creation steps on an existing database.

With PostgreSQL and Redis running and the local configs aligned, start:

```bash
# terminal 1, go-api/
make dev

# terminal 2, demo-bff/
npm run start:dev

# terminal 3, demo-fe/
npm run dev
```

`NEXT_PUBLIC_GRAPHQL_ENDPOINT` must point to the BFF; the game pages use the
same Apollo configuration as IAM, not a hardcoded endpoint. Open `/` for the
public catalog or `/admin` after login for the first permitted menu item.
`/admin/games` uses the same navigation/table/drawer conventions as IAM.
An expired session redirects to login instead of remaining stuck on permission
loading. Stop the frontend development server before `npm run build`; both
commands use `.next`.

`/iam/menus` lists parent menus with expandable child lists. The top
**Add Menu** button opens a right-hand drawer for name and optional description;
the button inside a folder opens a resource-selection dialog. Only resources
with a valid saved default VIEW are eligible. Drag a handle, or use its
Up/Down keys, to reorder siblings; the API saves the full order atomically.
Edit/delete and active toggles remain available, including existing nested
folders. A failed reorder keeps server order and displays an error.
After upgrading the local protobuf package, restart the BFF and go-api.

The management list is not the sidebar: inactive/empty folders remain visible
to managers, but sidebar parents require visible children. If System/Games is
missing, save Game Management's default VIEW `/admin/games`, then check Games
active and the user's VIEW permission. Having a VIEW action alone is not enough.

When GraphQL operations change, run `npm run graphql:codegen`.
`GRAPHQL_SCHEMA_URL` accepts a schema URL/file; protected introspection needs
`GRAPHQL_CODEGEN_TOKEN` with a valid access token. Do not disable BFF auth for
codegen or commit the token.

Draft metadata CRUD works without an asset build. Publishing requires
`GOAPI_GAME_ASSET_ORIGIN` to reference an operator-controlled HTTPS site on a
different registrable domain. Supply a permitted immutable build at
`<origin>/<64-character-sha256-key>/{manifest.json,index.html,cover.webp}` with
the headers and manifest described in the
[webgame spec](../ai/tasks/webgame-platform/spec.md#5-game-build-và-an-toàn-nội-dung).
The default `https://assets.invalid` deliberately cannot publish a real game.
No sample game or build is inserted automatically. Browser fixture tests verify
UI behavior, not real asset deployment, CSP enforcement or gameplay.

The public entry page is [src/app/page.tsx](src/app/page.tsx). The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Clear Architecture principles

```bash
src/
├── app/                     # Next.js App Router entrypoints
│   ├── auth/                # Login and forgot-password routes
│   ├── (authorized)/        # Protected admin, dashboard and IAM routes
│   ├── games/[slug]/        # Public game frame
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Entry/home
│
├── presentation/            # UI layer (components/pages/hooks)
│   ├── components/          # Reusable UI components (Button, Table, etc.)
│   ├── components/atoms     # Atoms (Button, Label, etc.)
│   ├── components/molecules # Molecules (Table, etc.)
│   ├── components/organisms # Organisms (SideLeft, SideRight, TopMenu, etc.)
│   ├── layouts/             # UI layout components (Sidebar, Header, etc.)
│   ├── context/             # Context of application
│   ├── hooks/               # Hooks that handle logic call api or logic of page
│   ├── providers/           # Providers: GraphqlProvider, LanguageProvider, NotificationProvider ...
│   └── pages/               # Page component and logic (mapped to routes)
│
├── domain/                  # Domain layer (entities, types)
│   ├── entities/            # Business models (User, Product)
│   └── stores/              # Store using Zustand
│
├── infrastructure/          # Infrastructure (APIs, databases)
│   ├── graphql/             # Apollo client, operations and generated hooks
│   └── i18n/                # Languages
│
├── common/                  # Common (configs, constants, interfaces, theme, utils, languages)
│   ├── configs/             # configs
│   ├── interfaces/          # interfaces
│   ├── theme/               # theme
│   ├── utils/               # utils
│   ├── languages/           # languages
│   └── constants/           # constants
│
└── styles/                  # Global CSS/styling

```

🧠 Example: Login Flow

Login UI calls a generated Apollo operation; BFF delegates to Go AuthService,
sets HttpOnly cookies and returns auth data. Authorized routes then load
current menu/permissions. See the [architecture](../ai/context/architecture.md).
