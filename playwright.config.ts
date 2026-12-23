import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 60000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3100",
    channel: "chrome",
    launchOptions: {
      args: ["--enable-unsafe-swiftshader", "--disable-gpu-compositing"],
    },
  },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    env: { SUPABASE_URL: "", SUPABASE_SECRET_KEY: "" },
  },
});
