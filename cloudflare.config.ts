import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "mathquiz",
		compatibilityDate: "2026-12-07",
		assets: {
			notFoundHandling: "single-page-application",
		},
	},
});
