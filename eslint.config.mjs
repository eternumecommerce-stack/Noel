import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // As páginas usam <a> de propósito: cada uma tem o próprio CSS e os próprios scripts
    // (JS puro em public/), então a troca de página precisa recarregar tudo, como antes.
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
  {
    // Backend (lib/) e scripts de linha de comando são CommonJS, rodados também direto pelo Node.
    files: ["lib/**/*.js", "scripts/**/*.js"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Scripts do navegador servidos como estão (JS puro, sem build).
    "public/**",
  ]),
]);

export default eslintConfig;
