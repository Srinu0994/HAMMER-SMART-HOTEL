import { defineConfig } from "vite";
export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 3000,
  },
  build: {
    rolldownOptions: {
      onwarn(warning, warn) {
        // React Router marks its browser entry as a client component. This is a client-only bundle.
        if (
          warning.code === "MODULE_LEVEL_DIRECTIVE" &&
          warning.message.includes("use client") &&
          warning.message.includes("react-router")
        )
          return;
        warn(warning);
      },
    },
  },
});
