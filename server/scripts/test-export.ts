import "dotenv/config";
import prisma from "../src/config/prisma.js";
import { createProject } from "../src/modules/projects/projects.service.js";
import { findFullById } from "../src/modules/projects/projects.repository.js";
import { buildExport } from "../src/modules/export/export.builder.js";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  console.log("PUBLIC_URL:", process.env.PUBLIC_URL);

  const result = await createProject("ccb3247b-d789-4426-bd84-4db1508b9ab2", {
    url: "https://shopee.ph/item/Example-Wireless-Earbuds-i.12345.67890",
    title: "Wireless Earbuds Pro",
    price: "P499",
    description:
      "Bluetooth 5.3 earbuds with noise cancellation and 30h battery life.",
    category: "Electronics",
    platform: "Shopee",
    features: ["Noise cancelling", "30h battery", "IPX5 waterproof"],
  });
  console.log("created:", result.id);

  for (let i = 0; i < 90; i++) {
    await sleep(2000);
    const p = await prisma.project.findUnique({
      where: { id: result.id },
    });
    if (!p) break;
    if (p.status === "complete" || p.status === "failed") {
      console.log("final status  :", p.status);
      console.log("failedAtStep  :", p.failedAtStep);
      console.log("errorMessage  :", p.errorMessage);

      if (p.status === "complete") {
        const full = await findFullById(result.id);
        console.log("exports rows  :", full?.exports.length);
        console.log("markdownUrl   :", full?.exports[0]?.markdownUrl);

        const { markdown } = buildExport(full!);
        const sections = markdown
          .split("\n")
          .filter((l) => l.startsWith("## "));
        console.log("md sections   :", JSON.stringify(sections));
        console.log("\n--- markdown preview ---");
        console.log(markdown.split("\n").slice(0, 28).join("\n"));
        console.log("--- end preview ---");
      }
      await prisma.project.delete({ where: { id: result.id } });
      console.log("\ncleanup: deleted test project");
      return;
    }
  }
  console.log("TIMEOUT — pipeline did not finish");
  await prisma.project.delete({ where: { id: result.id } }).catch(() => {});
}

main()
  .then(() => console.log("DONE"))
  .catch((err) => console.error("FAILED:", err))
  .finally(() => prisma.$disconnect());
