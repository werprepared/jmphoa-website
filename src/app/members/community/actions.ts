"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireApprovedUser } from "@/lib/authz";
import { readUploads, UploadError } from "@/lib/upload";
import { richTextIsEmpty } from "@/lib/richtext";

export type PostState = { error?: string } | undefined;

export async function createPostAction(_prev: PostState, formData: FormData): Promise<PostState> {
  const user = await requireApprovedUser();
  const categoryId = String(formData.get("categoryId") || "").trim();
  const body = String(formData.get("body") || "").trim();
  if (!categoryId) return { error: "Please choose a category." };
  if (richTextIsEmpty(body)) return { error: "Please write something to post." };

  const category = await prisma.communityCategory.findUnique({ where: { id: categoryId } });
  if (!category) return { error: "Please choose a valid category." };

  let imageUrl: string | undefined;
  let fileUrl: string | undefined;
  let fileName: string | undefined;
  try {
    const [attachment] = await readUploads(formData, "attachment", "media");
    if (attachment?.type.startsWith("image/")) {
      imageUrl = attachment.url;
    } else if (attachment) {
      fileUrl = attachment.url;
      fileName = attachment.name;
    }
  } catch (err) {
    if (err instanceof UploadError) return { error: err.message };
    throw err;
  }

  await prisma.communityPost.create({ data: { authorId: user.id, categoryId, body, imageUrl, fileUrl, fileName } });
  revalidatePath("/members/community");
}

export async function updatePostAction(postId: string, _prev: PostState, formData: FormData): Promise<PostState> {
  const user = await requireApprovedUser();
  const post = await prisma.communityPost.findUnique({ where: { id: postId } });
  if (!post) return { error: "Post not found." };
  if (post.authorId !== user.id && !user.roles.includes("ADMIN")) {
    return { error: "You don't have permission to edit this post." };
  }

  const categoryId = String(formData.get("categoryId") || "").trim();
  const body = String(formData.get("body") || "").trim();
  if (!categoryId) return { error: "Please choose a category." };
  if (richTextIsEmpty(body)) return { error: "Please write something to post." };

  const category = await prisma.communityCategory.findUnique({ where: { id: categoryId } });
  if (!category) return { error: "Please choose a valid category." };

  await prisma.communityPost.update({ where: { id: postId }, data: { categoryId, body } });
  revalidatePath("/members/community");
}

export async function createCommentAction(postId: string, formData: FormData) {
  const user = await requireApprovedUser();
  const body = String(formData.get("body") || "").trim();
  if (!body) return;

  let fileUrl: string | undefined;
  let fileName: string | undefined;
  try {
    const [file] = await readUploads(formData, "file", "document");
    fileUrl = file?.url;
    fileName = file?.name;
  } catch (err) {
    console.error("Community comment attachment upload failed:", err);
  }

  await prisma.communityComment.create({ data: { postId, authorId: user.id, body, fileUrl, fileName } });
  revalidatePath("/members/community");
}

export async function deletePostAction(postId: string) {
  const user = await requireApprovedUser();
  const post = await prisma.communityPost.findUnique({ where: { id: postId } });
  if (!post) return;
  if (post.authorId !== user.id && !user.roles.includes("ADMIN")) return;
  await prisma.communityPost.delete({ where: { id: postId } });
  revalidatePath("/members/community");
}
