import prisma from "../../config/prisma.js";
import type { CreateProjectInput } from "../../schemas/project.schema.js";

/**
 * Creates a project AND its product in one transaction.
 * If either insert fails, both roll back — no orphaned rows.
 */
export function createProjectWithProduct(
  userId: string,
  data: CreateProjectInput,
) {
  return prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        userId,
        url: data.url,
        status: "pending",
      },
    });

    await tx.product.create({
      data: {
        projectId: project.id,
        title: data.title,
        price: data.price,
        description: data.description,
        category: data.category,
        platform: data.platform,
        features: data.features,
      },
    });

    return project;
  });
}

/**
 * Lists a user's projects with their product, newest first.
 */
export function findByUserId(userId: string) {
  return prisma.project.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { product: true },
  });
}

/**
 * Fetches a project with ALL its generated content.
 * Content fields are null until background processing fills them.
 */
export function findFullById(id: string) {
  return prisma.project.findUnique({
    where: { id },
    include: {
      product: true,
      analysis: true,
      storyboard: true,
      script: true,
      prompt: true,
      exports: true,
    },
  });
}

/**
 * Updates a project's status + optional failure info.
 */
export function updateStatus(
  id: string,
  status: string,
  failedAtStep?: string | null,
  errorMessage?: string | null,
) {
  return prisma.project.update({
    where: { id },
    data: { status, failedAtStep, errorMessage },
  });
}
