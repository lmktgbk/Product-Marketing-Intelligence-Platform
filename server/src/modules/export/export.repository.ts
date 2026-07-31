import prisma from "../../config/prisma.js";

/**
 * Persists (or refreshes) the export row for a project.
 * One row per project: a second export run updates the URL rather than
 * duplicating rows. (`projectId` isn't unique in the schema, so this uses
 * a find-then-create-or-update instead of `upsert`.)
 */
export async function upsertExport(projectId: string, markdownUrl: string) {
  const existing = await prisma.export.findFirst({
    where: { projectId },
  });

  if (existing) {
    return prisma.export.update({
      where: { id: existing.id },
      data: { markdownUrl },
    });
  }

  return prisma.export.create({
    data: { projectId, markdownUrl },
  });
}
