const fs = require("fs");

module.exports = {
  root: true,
  parser: "@typescript-eslint/parser",
  plugins: ["@typescript-eslint", "prettier", "graphql", "@graphql-eslint"],
  extends: [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:prettier/recommended",
  ],
  rules: {
    "prettier/prettier": "error",
    "no-unused-vars": "off",
    "@typescript-eslint/no-unused-vars": ["warn"],
    "@typescript-eslint/explicit-module-boundary-types": "off",
  },

  overrides: [
    {
      files: ["*.ts"],
      excludedFiles: ["*.d.ts"],
      rules: {
        "@typescript-eslint/no-unused-expressions": "error",
      },
    },

    {
      files: ["*.graphql", "*.graphqls"],
      parser: require.resolve("@graphql-eslint/eslint-plugin"),
      parserOptions: {
        schema: "./**/*.graphqls",
      },
      plugins: ["@graphql-eslint"],
      rules: {
        "@graphql-eslint/known-type-names": "error",
        "@graphql-eslint/unique-operation-name": "error",
      },
    },
  ],
};
