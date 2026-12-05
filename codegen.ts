import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: [
    {
      [process.env.GRAPHQL_SCHEMA_URL || 'http://localhost:4000/graphql']: {
        headers: process.env.GRAPHQL_CODEGEN_TOKEN
          ? { Authorization: `Bearer ${process.env.GRAPHQL_CODEGEN_TOKEN}` }
          : {},
      },
    },
  ],
  documents: ['src/infrastructure/graphql/client.graphql'], // GraphQL queries/mutations
  generates: {
    'src/infrastructure/graphql/generated.tsx': {
      plugins: [
        'typescript',
        'typescript-operations',
        'typescript-react-apollo',
      ],
      config: {
        withHooks: true,
        withHOC: false,
        withComponent: false,
      },
    },
  },
};

export default config;
